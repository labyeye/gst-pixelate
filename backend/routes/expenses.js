const router = require("express").Router();
const Expense = require("../models/Expense");
const { protect } = require("../middleware/auth");

// GET /api/expenses
router.get("/", protect, async (req, res) => {
  try {
    const { category, paymentMode, limit = 100 } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (category) filter.category = category;
    if (paymentMode) filter.paymentMode = paymentMode;

    const expenses = await Expense.find(filter)
      .sort({ expenseDate: -1 })
      .limit(+limit);

    const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    res.json({ expenses, total: +total.toFixed(2) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/expenses
router.post("/", protect, async (req, res) => {
  try {
    const { category, description, vendorName, amount, gstAmount, paymentMode, expenseDate, reference, notes } = req.body;
    if (!category || !description || !amount) {
      return res.status(400).json({ message: "Category, description, and amount are required" });
    }

    const expense = await Expense.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      category,
      description,
      vendorName,
      amount: Number(amount),
      gstAmount: Number(gstAmount) || 0,
      paymentMode: paymentMode || "CASH",
      expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      reference,
      notes,
      createdBy: req.user._id,
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      tenantId: req.tenant._id,
    });
    if (!deleted) return res.status(404).json({ message: "Expense not found" });
    res.json({ message: "Expense deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
