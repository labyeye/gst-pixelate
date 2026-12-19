const router = require("express").Router();
const JournalEntry = require("../models/JournalEntry");
const ChartOfAccount = require("../models/ChartOfAccount");
const GSTInvoice = require("../models/GSTInvoice");
const PurchaseBill = require("../models/PurchaseBill");
const { protect } = require("../middleware/auth");

// GET /api/accounting/coa
router.get("/coa", protect, async (req, res) => {
  try {
    const accounts = await ChartOfAccount.find({
      tenantId: req.tenant._id,
      isActive: true,
    }).sort({ code: 1 });
    res.json(accounts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/accounting/journals
router.get("/journals", protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;
    const [journals, total] = await Promise.all([
      JournalEntry.find(filter)
        .populate("lines.accountId", "code name")
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      JournalEntry.countDocuments(filter),
    ]);
    res.json({ journals, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/accounting/journals
router.post("/journals", protect, async (req, res) => {
  try {
    const { date, description, reference, lines } = req.body;
    if (!lines?.length || lines.length < 2)
      return res
        .status(400)
        .json({ message: "At least 2 journal lines required" });

    const totalDebit = lines.reduce((s, l) => s + (l.debit || 0), 0);
    const totalCredit = lines.reduce((s, l) => s + (l.credit || 0), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return res
        .status(400)
        .json({ message: "Journal entry must balance (debit = credit)" });
    }

    const count = await JournalEntry.countDocuments({
      tenantId: req.tenant._id,
    });
    const entryNumber = `JNL-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const journal = await JournalEntry.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      entryNumber,
      date: new Date(date),
      description,
      reference,
      lines,
      totalDebit,
      totalCredit,
      status: "POSTED",
      createdBy: req.user._id,
    });
    res.status(201).json(journal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/accounting/pnl?from=&to=
router.get("/pnl", protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = from
      ? new Date(from)
      : new Date(new Date().getFullYear(), 3, 1);
    const toDate = to ? new Date(to) : new Date();

    const [incomeAgg, expenseAgg] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            invoiceDate: { $gte: fromDate, $lte: toDate },
            status: { $ne: "CANCELLED" },
          },
        },
        { $group: { _id: null, total: { $sum: "$subTotal" } } },
      ]),
      PurchaseBill.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            billDate: { $gte: fromDate, $lte: toDate },
          },
        },
        { $group: { _id: null, total: { $sum: "$subTotal" } } },
      ]),
    ]);

    const income = incomeAgg[0]?.total || 0;
    const expense = expenseAgg[0]?.total || 0;

    res.json({
      from: fromDate,
      to: toDate,
      income,
      expense,
      netProfit: income - expense,
      profitMargin:
        income > 0 ? +(((income - expense) / income) * 100).toFixed(2) : 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/accounting/ledger/:accountId
router.get("/ledger/:accountId", protect, async (req, res) => {
  try {
    const entries = await JournalEntry.find({
      tenantId: req.tenant._id,
      "lines.accountId": req.params.accountId,
      status: "POSTED",
    })
      .sort({ date: -1 })
      .limit(50);
    res.json(entries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
