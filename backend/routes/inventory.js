const router = require("express").Router();
const Product = require("../models/Product");
const ProductCategory = require("../models/ProductCategory");
const StockMovement = require("../models/StockMovement");
const Godown = require("../models/Godown");
const PurchaseBill = require("../models/PurchaseBill");
const GSTInvoice = require("../models/GSTInvoice");
const { protect } = require("../middleware/auth");

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────

// GET /api/inventory/products
router.get("/products", protect, async (req, res) => {
  try {
    const {
      q,
      page = 1,
      limit = 20,
      lowStock,
      categoryId,
      godownId,
    } = req.query;
    const filter = { tenantId: req.tenant._id, isActive: true };
    if (q)
      filter.$or = [
        { name: new RegExp(q, "i") },
        { sku: new RegExp(q, "i") },
        { hsnCode: new RegExp(q, "i") },
        { barcode: new RegExp(q, "i") },
      ];
    if (lowStock === "true")
      filter.$expr = { $lte: ["$currentStock", "$minStock"] };
    if (categoryId) filter.categoryId = categoryId;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("categoryId", "name")
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      Product.countDocuments(filter),
    ]);
    res.json({ products, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inventory/products
router.post("/products", protect, async (req, res) => {
  try {
    const { openingStock, openingRate, ...rest } = req.body;
    const initialStock = Number(openingStock ?? rest.currentStock ?? 0);
    const product = await Product.create({
      ...rest,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
      currentStock: initialStock,
    });

    // Log opening stock movement
    if (initialStock > 0) {
      await StockMovement.create({
        tenantId: req.tenant._id,
        productId: product._id,
        type: "OPENING",
        qty: initialStock,
        rate: openingRate || product.purchasePrice || 0,
        value: initialStock * (openingRate || product.purchasePrice || 0),
        stockBefore: 0,
        stockAfter: initialStock,
        notes: "Opening stock",
        createdBy: req.user._id,
      });
    }

    res.status(201).json(product);
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: "SKU already exists" });
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/inventory/products/:id
router.put("/products/:id", protect, async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      req.body,
      { new: true, runValidators: true },
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE (soft) /api/inventory/products/:id
router.delete("/products/:id", protect, async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { isActive: false },
      { new: true },
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deactivated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/inventory/low-stock
router.get("/low-stock", protect, async (req, res) => {
  try {
    const products = await Product.find({
      tenantId: req.tenant._id,
      isActive: true,
      $expr: { $lte: ["$currentStock", "$minStock"] },
    })
      .sort({ currentStock: 1 })
      .limit(50);
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inventory/products/:id/adjust-stock
router.post("/products/:id/adjust-stock", protect, async (req, res) => {
  try {
    const { adjustment, reason } = req.body;
    const product = await Product.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });

    const stockBefore = product.currentStock;
    const stockAfter = stockBefore + adjustment;

    product.currentStock = stockAfter;
    await product.save();

    await StockMovement.create({
      tenantId: req.tenant._id,
      productId: product._id,
      type: adjustment > 0 ? "ADJUSTMENT_ADD" : "ADJUSTMENT_SUB",
      qty: Math.abs(adjustment),
      rate: product.purchasePrice || 0,
      value: Math.abs(adjustment) * (product.purchasePrice || 0),
      stockBefore,
      stockAfter,
      notes: reason || "Manual adjustment",
      createdBy: req.user._id,
    });

    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── CATEGORIES ────────────────────────────────────────────────────────────────

// GET /api/inventory/categories
router.get("/categories", protect, async (req, res) => {
  try {
    const categories = await ProductCategory.find({
      tenantId: req.tenant._id,
      isActive: true,
    })
      .populate("parentId", "name")
      .sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inventory/categories
router.post("/categories", protect, async (req, res) => {
  try {
    const category = await ProductCategory.create({
      ...req.body,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
    });
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/inventory/categories/:id
router.put("/categories/:id", protect, async (req, res) => {
  try {
    const category = await ProductCategory.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      req.body,
      { new: true },
    );
    if (!category)
      return res.status(404).json({ message: "Category not found" });
    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/inventory/categories/:id
router.delete("/categories/:id", protect, async (req, res) => {
  try {
    await ProductCategory.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { isActive: false },
    );
    res.json({ message: "Category deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GODOWNS ───────────────────────────────────────────────────────────────────

// GET /api/inventory/godowns
router.get("/godowns", protect, async (req, res) => {
  try {
    const godowns = await Godown.find({
      tenantId: req.tenant._id,
      isActive: true,
    }).sort({ name: 1 });
    res.json(godowns);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inventory/godowns
router.post("/godowns", protect, async (req, res) => {
  try {
    const godown = await Godown.create({
      ...req.body,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
    });
    res.status(201).json(godown);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/inventory/godowns/:id
router.put("/godowns/:id", protect, async (req, res) => {
  try {
    const godown = await Godown.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      req.body,
      { new: true },
    );
    if (!godown) return res.status(404).json({ message: "Godown not found" });
    res.json(godown);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/inventory/godowns/:id
router.delete("/godowns/:id", protect, async (req, res) => {
  try {
    await Godown.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { isActive: false },
    );
    res.json({ message: "Godown deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── STOCK MOVEMENTS ──────────────────────────────────────────────────────────

// GET /api/inventory/movements — all movements for tenant (last 200)
router.get("/movements", protect, async (req, res) => {
  try {
    const { productId, type, from, to, page = 1, limit = 50 } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (productId) filter.productId = productId;
    if (type) filter.type = type;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate("productId", "name sku unit")
        .populate("godownId", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      StockMovement.countDocuments(filter),
    ]);

    res.json({ movements, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/inventory/stock-ledger/:productId — full movement history for one product
router.get("/stock-ledger/:productId", protect, async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.productId,
      tenantId: req.tenant._id,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });

    const movements = await StockMovement.find({
      tenantId: req.tenant._id,
      productId: req.params.productId,
    })
      .populate("godownId", "name")
      .sort({ createdAt: 1 });

    res.json({ product, movements });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── STOCK TRANSFER ────────────────────────────────────────────────────────────

// POST /api/inventory/stock-transfer
router.post("/stock-transfer", protect, async (req, res) => {
  try {
    const { productId, fromGodownId, toGodownId, qty, notes } = req.body;
    if (!productId || !qty || qty <= 0)
      return res.status(400).json({ message: "productId and qty required" });

    const product = await Product.findOne({
      _id: productId,
      tenantId: req.tenant._id,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.currentStock < qty)
      return res.status(400).json({ message: "Insufficient stock" });

    const stockBefore = product.currentStock;
    product.currentStock = stockBefore - qty;
    await product.save();

    const now = new Date();
    await StockMovement.insertMany([
      {
        tenantId: req.tenant._id,
        productId,
        godownId: fromGodownId || null,
        type: "OUTWARD_TRANSFER",
        qty,
        rate: product.purchasePrice || 0,
        value: qty * (product.purchasePrice || 0),
        stockBefore,
        stockAfter: product.currentStock,
        notes: notes || `Transfer to ${toGodownId ? "godown" : "main"}`,
        refModel: "StockTransfer",
        party: `→ ${toGodownId ? "Godown" : "Main Store"}`,
        createdBy: req.user._id,
        createdAt: now,
      },
      {
        tenantId: req.tenant._id,
        productId,
        godownId: toGodownId || null,
        type: "INWARD_TRANSFER",
        qty,
        rate: product.purchasePrice || 0,
        value: qty * (product.purchasePrice || 0),
        stockBefore: product.currentStock,
        stockAfter: product.currentStock,
        notes: notes || `Transfer from ${fromGodownId ? "godown" : "main"}`,
        refModel: "StockTransfer",
        party: `← ${fromGodownId ? "Godown" : "Main Store"}`,
        createdBy: req.user._id,
        createdAt: now,
      },
    ]);

    res.json({
      message: "Transfer recorded",
      currentStock: product.currentStock,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── VALUATION ─────────────────────────────────────────────────────────────────

// GET /api/inventory/valuation — weighted average stock valuation
router.get("/valuation", protect, async (req, res) => {
  try {
    const products = await Product.find({
      tenantId: req.tenant._id,
      isActive: true,
      currentStock: { $gt: 0 },
    })
      .populate("categoryId", "name")
      .sort({ name: 1 });

    const valuationRows = products.map((p) => ({
      _id: p._id,
      sku: p.sku,
      name: p.name,
      category: p.categoryId?.name || "Uncategorized",
      unit: p.unit,
      currentStock: p.currentStock,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      stockValue: +(p.currentStock * p.purchasePrice).toFixed(2),
      mrpValue: +(p.currentStock * p.sellingPrice).toFixed(2),
      hsnCode: p.hsnCode,
      gstRate: p.gstRate,
    }));

    const totalStockValue = +valuationRows
      .reduce((s, r) => s + r.stockValue, 0)
      .toFixed(2);
    const totalMrpValue = +valuationRows
      .reduce((s, r) => s + r.mrpValue, 0)
      .toFixed(2);

    res.json({
      rows: valuationRows,
      totalStockValue,
      totalMrpValue,
      count: valuationRows.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── SUMMARY STATS ─────────────────────────────────────────────────────────────

// GET /api/inventory/summary
router.get("/summary", protect, async (req, res) => {
  try {
    const tid = req.tenant._id;
    const [totalProducts, lowStockCount, outOfStock, valuationAgg] =
      await Promise.all([
        Product.countDocuments({ tenantId: tid, isActive: true }),
        Product.countDocuments({
          tenantId: tid,
          isActive: true,
          $expr: {
            $and: [
              { $lte: ["$currentStock", "$minStock"] },
              { $gt: ["$currentStock", 0] },
            ],
          },
        }),
        Product.countDocuments({
          tenantId: tid,
          isActive: true,
          currentStock: 0,
        }),
        Product.aggregate([
          { $match: { tenantId: tid, isActive: true } },
          {
            $group: {
              _id: null,
              totalValue: {
                $sum: { $multiply: ["$currentStock", "$purchasePrice"] },
              },
              totalItems: { $sum: "$currentStock" },
            },
          },
        ]),
      ]);

    const agg = valuationAgg[0] || { totalValue: 0, totalItems: 0 };
    res.json({
      totalProducts,
      lowStockCount,
      outOfStock,
      totalStockValue: +agg.totalValue.toFixed(2),
      totalStockItems: agg.totalItems,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
