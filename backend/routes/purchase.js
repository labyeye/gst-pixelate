const router = require("express").Router();
const PurchaseBill = require("../models/PurchaseBill");
const PurchaseOrder = require("../models/PurchaseOrder");
const Vendor = require("../models/Vendor");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const { protect } = require("../middleware/auth");
const { calcGST } = require("../utils/helpers");

// ─── PURCHASE BILLS ────────────────────────────────────────────────────────────

// GET /api/purchase/bills
router.get("/bills", protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20, vendorId, from, to } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.paymentStatus = status;
    if (vendorId) filter.vendorId = vendorId;
    if (from || to) {
      filter.billDate = {};
      if (from) filter.billDate.$gte = new Date(from);
      if (to) filter.billDate.$lte = new Date(to);
    }

    const [bills, total] = await Promise.all([
      PurchaseBill.find(filter)
        .populate("vendorId", "name gstin")
        .sort({ billDate: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      PurchaseBill.countDocuments(filter),
    ]);
    res.json({ bills, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase/bills
router.post("/bills", protect, async (req, res) => {
  try {
    const {
      vendorId,
      billNumber,
      billDate,
      dueDate,
      placeOfSupply,
      lineItems,
      notes,
      purchaseOrderId,
    } = req.body;
    if (!vendorId || !lineItems?.length)
      return res
        .status(400)
        .json({ message: "Vendor and line items required" });

    const tenantState = req.tenant.state || "";
    const vendor = await Vendor.findById(vendorId);
    const vendorState = vendor?.state || "";
    const isInterState = tenantState !== vendorState;

    const processedItems = lineItems.map((item) => {
      const taxableAmount = +(item.quantity * item.rate).toFixed(2);
      const { igst, cgst, sgst } = calcGST(
        taxableAmount,
        item.gstRate || 0,
        isInterState,
      );
      return {
        ...item,
        taxableAmount,
        igst,
        cgst,
        sgst,
        cess: 0,
        total: +(taxableAmount + igst + cgst + sgst).toFixed(2),
      };
    });

    const subTotal = +processedItems
      .reduce((s, i) => s + i.taxableAmount, 0)
      .toFixed(2);
    const cgstAmount = +processedItems
      .reduce((s, i) => s + i.cgst, 0)
      .toFixed(2);
    const sgstAmount = +processedItems
      .reduce((s, i) => s + i.sgst, 0)
      .toFixed(2);
    const igstAmount = +processedItems
      .reduce((s, i) => s + i.igst, 0)
      .toFixed(2);
    const totalAmount = +(
      subTotal +
      cgstAmount +
      sgstAmount +
      igstAmount
    ).toFixed(2);

    const bill = await PurchaseBill.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      vendorId,
      purchaseOrderId: purchaseOrderId || null,
      billNumber,
      placeOfSupply,
      billDate: new Date(billDate),
      dueDate: dueDate ? new Date(dueDate) : null,
      subTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      cessAmount: 0,
      totalAmount,
      lineItems: processedItems,
      notes,
      createdBy: req.user._id,
    });

    // Update stock and log movements
    for (const item of processedItems) {
      if (!item.productId) continue;
      const product = await Product.findById(item.productId);
      if (!product) continue;

      const stockBefore = product.currentStock;
      const stockAfter = stockBefore + item.quantity;
      product.currentStock = stockAfter;
      await product.save();

      await StockMovement.create({
        tenantId: req.tenant._id,
        productId: item.productId,
        type: "INWARD_PURCHASE",
        qty: item.quantity,
        rate: item.rate,
        value: +(item.quantity * item.rate).toFixed(2),
        refModel: "PurchaseBill",
        refId: bill._id,
        refNumber: billNumber || String(bill._id).slice(-8),
        party: vendor?.name || "Unknown Vendor",
        stockBefore,
        stockAfter,
        createdBy: req.user._id,
      });
    }

    // Update PO received quantities if linked
    if (purchaseOrderId) {
      const po = await PurchaseOrder.findById(purchaseOrderId);
      if (po) {
        for (const item of processedItems) {
          const poLine = po.lineItems.find(
            (l) => l.productId?.toString() === item.productId?.toString(),
          );
          if (poLine)
            poLine.receivedQty = (poLine.receivedQty || 0) + item.quantity;
        }
        const allReceived = po.lineItems.every(
          (l) => (l.receivedQty || 0) >= l.quantity,
        );
        const anyReceived = po.lineItems.some((l) => (l.receivedQty || 0) > 0);
        po.status = allReceived
          ? "RECEIVED"
          : anyReceived
            ? "PARTIALLY_RECEIVED"
            : po.status;
        po.billIds.push(bill._id);
        await po.save();
      }
    }

    res.status(201).json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/purchase/bills/:id/payment
router.put("/bills/:id/payment", protect, async (req, res) => {
  try {
    const { amount } = req.body;
    const bill = await PurchaseBill.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    });
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    bill.paidAmount = (bill.paidAmount || 0) + amount;
    bill.paymentStatus =
      bill.paidAmount >= bill.totalAmount ? "PAID" : "PARTIAL";
    await bill.save();
    res.json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── VENDORS ───────────────────────────────────────────────────────────────────

// GET /api/purchase/vendors
router.get("/vendors", protect, async (req, res) => {
  try {
    const { q, page = 1, limit = 50 } = req.query;
    const filter = { tenantId: req.tenant._id, isActive: true };
    if (q)
      filter.$or = [
        { name: new RegExp(q, "i") },
        { gstin: new RegExp(q, "i") },
      ];
    const [vendors, total] = await Promise.all([
      Vendor.find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      Vendor.countDocuments(filter),
    ]);
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase/vendors
router.post("/vendors", protect, async (req, res) => {
  try {
    const vendor = await Vendor.create({
      ...req.body,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
    });
    res.status(201).json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/purchase/vendors/:id
router.put("/vendors/:id", protect, async (req, res) => {
  try {
    const vendor = await Vendor.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      req.body,
      { new: true },
    );
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── PURCHASE ORDERS ───────────────────────────────────────────────────────────

// GET /api/purchase/orders
router.get("/orders", protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20, vendorId } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;
    if (vendorId) filter.vendorId = vendorId;

    const [orders, total] = await Promise.all([
      PurchaseOrder.find(filter)
        .populate("vendorId", "name gstin mobile")
        .sort({ orderDate: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      PurchaseOrder.countDocuments(filter),
    ]);
    res.json({ orders, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/purchase/orders/:id
router.get("/orders/:id", protect, async (req, res) => {
  try {
    const order = await PurchaseOrder.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    })
      .populate("vendorId", "name gstin address state mobile email")
      .populate("lineItems.productId", "name sku unit hsnCode")
      .populate("billIds", "billNumber totalAmount billDate paymentStatus");
    if (!order) return res.status(404).json({ message: "PO not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase/orders
router.post("/orders", protect, async (req, res) => {
  try {
    const {
      vendorId,
      orderDate,
      expectedDeliveryDate,
      placeOfSupply,
      lineItems,
      notes,
    } = req.body;
    if (!vendorId || !lineItems?.length)
      return res
        .status(400)
        .json({ message: "Vendor and line items required" });

    const tenantState = req.tenant.state || "";
    const vendor = await Vendor.findById(vendorId);
    const isInterState = tenantState !== (vendor?.state || "");

    const processedItems = lineItems.map((item) => {
      const taxableAmount = +(item.quantity * item.rate).toFixed(2);
      const { igst, cgst, sgst } = calcGST(
        taxableAmount,
        item.gstRate || 18,
        isInterState,
      );
      return {
        ...item,
        taxableAmount,
        igst,
        cgst,
        sgst,
        total: +(taxableAmount + igst + cgst + sgst).toFixed(2),
        receivedQty: 0,
      };
    });

    const subTotal = +processedItems
      .reduce((s, i) => s + i.taxableAmount, 0)
      .toFixed(2);
    const cgstAmount = +processedItems
      .reduce((s, i) => s + i.cgst, 0)
      .toFixed(2);
    const sgstAmount = +processedItems
      .reduce((s, i) => s + i.sgst, 0)
      .toFixed(2);
    const igstAmount = +processedItems
      .reduce((s, i) => s + i.igst, 0)
      .toFixed(2);
    const totalAmount = +(
      subTotal +
      cgstAmount +
      sgstAmount +
      igstAmount
    ).toFixed(2);

    // Auto-generate PO number
    const count = await PurchaseOrder.countDocuments({
      tenantId: req.tenant._id,
    });
    const orderNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const order = await PurchaseOrder.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      vendorId,
      orderNumber,
      orderDate: new Date(orderDate),
      expectedDeliveryDate: expectedDeliveryDate
        ? new Date(expectedDeliveryDate)
        : null,
      placeOfSupply,
      subTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      totalAmount,
      lineItems: processedItems,
      notes,
      createdBy: req.user._id,
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/purchase/orders/:id/status
router.put("/orders/:id/status", protect, async (req, res) => {
  try {
    const order = await PurchaseOrder.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { status: req.body.status },
      { new: true },
    ).populate("vendorId", "name");
    if (!order) return res.status(404).json({ message: "PO not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase/orders/:id/receive — GRN: mark items received, update stock
router.post("/orders/:id/receive", protect, async (req, res) => {
  try {
    const { receivedItems, godownId } = req.body;
    // receivedItems: [{ lineItemIndex, receivedQty }]

    const order = await PurchaseOrder.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    }).populate("vendorId", "name");
    if (!order) return res.status(404).json({ message: "PO not found" });

    for (const recv of receivedItems) {
      const line = order.lineItems[recv.lineItemIndex];
      if (!line) continue;
      const qty = Math.min(
        recv.receivedQty,
        line.quantity - (line.receivedQty || 0),
      );
      if (qty <= 0) continue;

      line.receivedQty = (line.receivedQty || 0) + qty;

      if (line.productId) {
        const product = await Product.findById(line.productId);
        if (product) {
          const stockBefore = product.currentStock;
          product.currentStock = stockBefore + qty;
          await product.save();

          await StockMovement.create({
            tenantId: req.tenant._id,
            productId: line.productId,
            godownId: godownId || null,
            type: "INWARD_GRN",
            qty,
            rate: line.rate,
            value: +(qty * line.rate).toFixed(2),
            refModel: "PurchaseOrder",
            refId: order._id,
            refNumber: order.orderNumber,
            party: order.vendorId?.name || "Vendor",
            stockBefore,
            stockAfter: product.currentStock,
            createdBy: req.user._id,
          });
        }
      }
    }

    const allReceived = order.lineItems.every(
      (l) => (l.receivedQty || 0) >= l.quantity,
    );
    const anyReceived = order.lineItems.some((l) => (l.receivedQty || 0) > 0);
    order.status = allReceived
      ? "RECEIVED"
      : anyReceived
        ? "PARTIALLY_RECEIVED"
        : order.status;

    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase/orders/:id/convert-to-bill — create PurchaseBill from PO
router.post("/orders/:id/convert-to-bill", protect, async (req, res) => {
  try {
    const order = await PurchaseOrder.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    }).populate("vendorId");
    if (!order) return res.status(404).json({ message: "PO not found" });

    const { billNumber, billDate } = req.body;

    const bill = await PurchaseBill.create({
      tenantId: req.tenant._id,
      branchId: order.branchId,
      vendorId: order.vendorId._id,
      purchaseOrderId: order._id,
      billNumber: billNumber || order.orderNumber.replace("PO-", "BILL-"),
      billDate: billDate ? new Date(billDate) : new Date(),
      placeOfSupply: order.placeOfSupply,
      subTotal: order.subTotal,
      cgstAmount: order.cgstAmount,
      sgstAmount: order.sgstAmount,
      igstAmount: order.igstAmount,
      cessAmount: 0,
      totalAmount: order.totalAmount,
      lineItems: order.lineItems.map((l) => ({
        productId: l.productId,
        description: l.description,
        hsnSac: l.hsnSac,
        quantity: l.quantity,
        unit: l.unit,
        rate: l.rate,
        taxableAmount: l.taxableAmount,
        gstRate: l.gstRate,
        cgst: l.cgst,
        sgst: l.sgst,
        igst: l.igst,
        total: l.total,
      })),
      createdBy: req.user._id,
    });

    order.billIds.push(bill._id);
    if (order.status === "SENT" || order.status === "ACKNOWLEDGED") {
      order.status = "RECEIVED";
    }
    await order.save();

    res.status(201).json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
