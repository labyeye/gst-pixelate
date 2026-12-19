const router = require("express").Router();
const Customer = require("../models/Customer");
const KhataTransaction = require("../models/KhataTransaction");
const { protect } = require("../middleware/auth");
const { recordKhataEntry } = require("../services/invoiceService");

// GET /api/khata/summary
router.get("/summary", protect, async (req, res) => {
  try {
    const customers = await Customer.find({
      tenantId: req.tenant._id,
      isActive: true,
      khataBalance: { $ne: 0 },
    })
      .select("name mobile khataBalance lastKhataAt creditLimit")
      .sort({ khataBalance: -1 });

    const totalReceivable = customers
      .filter((c) => c.khataBalance > 0)
      .reduce((s, c) => s + c.khataBalance, 0);

    res.json({
      totalReceivable: +totalReceivable.toFixed(2),
      customersWithBalance: customers.length,
      customers,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/khata/customers/:customerId
router.get("/customers/:customerId", protect, async (req, res) => {
  try {
    const customer = await Customer.findOne({
      _id: req.params.customerId,
      tenantId: req.tenant._id,
    });
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const transactions = await KhataTransaction.find({
      tenantId: req.tenant._id,
      customerId: customer._id,
    })
      .sort({ date: -1 })
      .limit(100);

    res.json({ customer, transactions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/khata/customers/:customerId/payment
router.post("/customers/:customerId/payment", protect, async (req, res) => {
  try {
    const { amount, mode = "CASH", reference = "", notes = "" } = req.body;
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      return res.status(400).json({ message: "Valid payment amount is required" });
    }

    const entry = await recordKhataEntry({
      tenantId: req.tenant._id,
      customerId: req.params.customerId,
      type: "CREDIT",
      amount: amt,
      mode,
      reference,
      notes: notes || "Khata settlement",
      userId: req.user._id,
    });

    if (!entry) return res.status(404).json({ message: "Customer not found" });
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
