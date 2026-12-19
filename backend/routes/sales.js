const router = require("express").Router();
const SalesOrder = require("../models/SalesOrder");
const Customer = require("../models/Customer");
const { protect } = require("../middleware/auth");

// GET /api/sales/orders
router.get("/orders", protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20, q } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      SalesOrder.find(filter)
        .populate("customerId", "name gstin")
        .sort({ orderDate: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      SalesOrder.countDocuments(filter),
    ]);
    res.json({ orders, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/sales/orders
router.post("/orders", protect, async (req, res) => {
  try {
    const {
      customerId,
      orderDate,
      deliveryDate,
      placeOfSupply,
      lineItems,
      notes,
    } = req.body;
    if (!customerId || !lineItems?.length)
      return res
        .status(400)
        .json({ message: "Customer and line items required" });

    const totalAmount = lineItems.reduce((s, i) => s + i.quantity * i.rate, 0);
    const count = await SalesOrder.countDocuments({ tenantId: req.tenant._id });
    const orderNumber = `SO-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const order = await SalesOrder.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      customerId,
      orderNumber,
      orderDate: new Date(orderDate),
      deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
      placeOfSupply,
      lineItems,
      notes,
      totalAmount,
      createdBy: req.user._id,
    });
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/sales/customers
router.get("/customers", protect, async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = { tenantId: req.tenant._id, isActive: true };
    if (q)
      filter.$or = [
        { name: new RegExp(q, "i") },
        { gstin: new RegExp(q, "i") },
        { mobile: new RegExp(q, "i") },
      ];
    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      Customer.countDocuments(filter),
    ]);
    res.json({ customers, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/sales/customers
router.post("/customers", protect, async (req, res) => {
  try {
    const customer = await Customer.create({
      ...req.body,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
    });
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/sales/orders/:id/status
router.put("/orders/:id/status", protect, async (req, res) => {
  try {
    const order = await SalesOrder.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { status: req.body.status },
      { new: true },
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
