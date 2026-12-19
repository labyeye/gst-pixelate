const router = require("express").Router();
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const GSTInvoice = require("../models/GSTInvoice");
const ShiftClose = require("../models/ShiftClose");
const Expense = require("../models/Expense");
const { protect, checkInvoiceLimit } = require("../middleware/auth");
const { generateInvoiceNumber, getCurrentFY } = require("../utils/helpers");
const {
  resolveTaxMode,
  resolveDocumentType,
  calculateDocumentTotals,
  generateUpiQrPayload,
} = require("../utils/taxEngine");
const {
  deductStockForInvoice,
  recordKhataEntry,
  logAudit,
} = require("../services/invoiceService");

// GET /api/pos/quick-items
router.get("/quick-items", protect, async (req, res) => {
  try {
    const { q, categoryId } = req.query;
    const filter = { tenantId: req.tenant._id, isActive: true };
    if (categoryId) filter.categoryId = categoryId;
    if (q) {
      filter.$or = [
        { name: new RegExp(q, "i") },
        { sku: new RegExp(q, "i") },
        { barcode: new RegExp(q, "i") },
      ];
    }
    const products = await Product.find(filter)
      .populate("bom.productId", "name currentStock unit")
      .sort({ isQuickTap: -1, name: 1 })
      .limit(100);

    const enriched = products.map((p) => {
      const obj = p.toObject();
      if (Array.isArray(obj.bom) && obj.bom.length > 0) {
        const capacities = obj.bom
          .filter((b) => b.productId && b.qty > 0)
          .map((b) => Math.floor((b.productId.currentStock || 0) / b.qty));
        obj.canMakeUnits = capacities.length ? Math.min(...capacities) : null;
      }
      return obj;
    });
    res.json({ products: enriched });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/pos/shifts/current
router.get("/shifts/current", protect, async (req, res) => {
  try {
    const shift = await ShiftClose.findOne({
      tenantId: req.tenant._id,
      status: "OPEN",
    }).sort({ openedAt: -1 });
    res.json({ shift });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/pos/shifts/open
router.post("/shifts/open", protect, async (req, res) => {
  try {
    const existing = await ShiftClose.findOne({
      tenantId: req.tenant._id,
      status: "OPEN",
    });
    if (existing) return res.json({ shift: existing });

    const shift = await ShiftClose.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      openedBy: req.user._id,
      openingCash: Number(req.body.openingCash) || 0,
      status: "OPEN",
    });
    res.status(201).json({ shift });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/pos/shifts/close
router.post("/shifts/close", protect, async (req, res) => {
  try {
    const shift = await ShiftClose.findOne({
      tenantId: req.tenant._id,
      status: "OPEN",
    }).sort({ openedAt: -1 });
    if (!shift) return res.status(404).json({ message: "No open shift found" });

    const [invoices, cashExpenses] = await Promise.all([
      GSTInvoice.find({
        tenantId: req.tenant._id,
        status: { $ne: "CANCELLED" },
        $or: [{ shiftId: shift._id }, { createdAt: { $gte: shift.openedAt } }],
      }),
      Expense.find({
        tenantId: req.tenant._id,
        paymentMode: "CASH",
        createdAt: { $gte: shift.openedAt },
      }),
    ]);

    let totalCashSales = 0;
    let totalUpiSales = 0;
    let totalCardBankSales = 0;
    let totalKhataSales = 0;

    for (const inv of invoices) {
      let paidHere = 0;
      for (const p of inv.payments || []) {
        paidHere += p.amount || 0;
        if (p.mode === "CASH") totalCashSales += p.amount || 0;
        else if (p.mode === "UPI") totalUpiSales += p.amount || 0;
        else if (["CARD", "BANK", "CHEQUE"].includes(p.mode)) totalCardBankSales += p.amount || 0;
      }
      if (inv.paymentStatus === "PENDING" || paidHere < inv.totalAmount) {
        totalKhataSales += Math.max(0, (inv.totalAmount || 0) - paidHere);
      }
    }

    const totalExpensesPaidInCash = cashExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const expectedCash = +(shift.openingCash + totalCashSales - totalExpensesPaidInCash).toFixed(2);
    const actualCash = req.body.actualCash !== undefined ? Number(req.body.actualCash) : expectedCash;

    shift.status = "CLOSED";
    shift.closedBy = req.user._id;
    shift.closedAt = new Date();
    shift.totalCashSales = +totalCashSales.toFixed(2);
    shift.totalUpiSales = +totalUpiSales.toFixed(2);
    shift.totalCardBankSales = +totalCardBankSales.toFixed(2);
    shift.totalKhataSales = +totalKhataSales.toFixed(2);
    shift.totalExpensesPaidInCash = +totalExpensesPaidInCash.toFixed(2);
    shift.expectedCash = expectedCash;
    shift.actualCash = actualCash;
    shift.cashVariance = +(actualCash - expectedCash).toFixed(2);
    shift.totalBills = invoices.length;
    shift.notes = req.body.notes;
    await shift.save();

    res.json({ shift });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/pos/shifts
router.get("/shifts", protect, async (req, res) => {
  try {
    const shifts = await ShiftClose.find({ tenantId: req.tenant._id })
      .sort({ openedAt: -1 })
      .limit(30);
    res.json({ shifts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/pos/checkout — Ultra-fast 1-tap POS billing
router.post("/checkout", protect, checkInvoiceLimit, async (req, res) => {
  try {
    const {
      items = [],
      customerId,
      customerName,
      paymentMode = "CASH", // CASH | UPI | CARD | KHATA
      orderMode = "COUNTER", // COUNTER | DINE_IN | PARCEL | AGGREGATOR
      tableNumber,
      discountAmount = 0,
      notes,
    } = req.body;

    if (!items.length) {
      return res.status(400).json({ message: "Cart is empty" });
    }
    if (paymentMode === "KHATA" && !customerId) {
      return res.status(400).json({ message: "Select a customer for Khata / Udhaar billing" });
    }

    const customer = customerId ? await Customer.findById(customerId) : null;
    const taxMode = resolveTaxMode(req.tenant, null, "CASH_MEMO");
    const documentType =
      taxMode === "NON_GST"
        ? "CASH_MEMO"
        : resolveDocumentType(taxMode);

    const calc = calculateDocumentTotals({
      taxMode,
      documentType,
      tenantState: req.tenant.state || "",
      tenantGstin: req.tenant.gstin || "",
      placeOfSupply: customer?.state || req.tenant.state || "Counter",
      customerState: customer?.state || "",
      customerGstin: customer?.gstin || "",
      lineItems: items,
      discountAmount,
      roundOffMode: req.tenant.settings?.roundOffMode || "AUTO",
    });

    // Get or auto-open shift for token numbering
    let shift = await ShiftClose.findOne({ tenantId: req.tenant._id, status: "OPEN" });
    if (!shift) {
      shift = await ShiftClose.create({
        tenantId: req.tenant._id,
        branchId: req.user.branchId,
        openedBy: req.user._id,
        openingCash: 0,
      });
    }
    shift.lastTokenNumber = (shift.lastTokenNumber || 0) + 1;
    await shift.save();

    const invoiceNumber = await generateInvoiceNumber(req.tenant, documentType, {
      date: new Date(),
      simpleCounter: Boolean(req.tenant.settings?.simpleCounterMode),
    });

    const upiQrString = req.tenant.upiId
      ? generateUpiQrPayload({
          upiId: req.tenant.upiId,
          payeeName: req.tenant.upiName || req.tenant.companyName,
          amount: calc.totalAmount,
          txnRef: invoiceNumber,
          note: `Token #${shift.lastTokenNumber}`,
        })
      : "";

    const isKhata = paymentMode === "KHATA";
    const invoice = await GSTInvoice.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      customerId: customerId || null,
      customerName: customerName || customer?.name || "Walk-in Customer",
      invoiceNumber,
      financialYear: req.tenant.currentFY || getCurrentFY(),
      invoiceType: documentType,
      taxMode,
      invoiceDate: new Date(),
      placeOfSupply: calc.resolvedPlaceOfSupply || "Counter",
      tokenNumber: shift.lastTokenNumber,
      shiftId: shift._id,
      orderMode,
      tableNumber,
      kotStatus: req.tenant.settings?.enableKot ? "PENDING" : "NONE",
      subTotal: calc.subTotal,
      cgstAmount: calc.cgstAmount,
      sgstAmount: calc.sgstAmount,
      igstAmount: calc.igstAmount,
      cessAmount: calc.cessAmount,
      discountAmount: calc.discountAmount,
      totalAmount: calc.totalAmount,
      roundOff: calc.roundOff,
      netPayable: calc.totalAmount,
      upiQrString,
      status: isKhata ? "CONFIRMED" : "PAID",
      paymentStatus: isKhata ? "PENDING" : "PAID",
      paidAmount: isKhata ? 0 : calc.totalAmount,
      payments: isKhata
        ? []
        : [{ amount: calc.totalAmount, mode: paymentMode, createdBy: req.user._id }],
      lineItems: calc.lineItems,
      notes,
      createdBy: req.user._id,
    });

    await deductStockForInvoice(invoice, req.user._id, invoice.customerName);

    if (isKhata && customerId) {
      await recordKhataEntry({
        tenantId: req.tenant._id,
        customerId,
        type: "DEBIT",
        amount: calc.totalAmount,
        mode: "KHATA",
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        notes: `POS Token #${shift.lastTokenNumber}`,
        userId: req.user._id,
      });
    }

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "POS_CHECKOUT",
      module: "POS",
      entityId: invoice._id,
      description: `POS ${invoice.invoiceNumber} (Token #${shift.lastTokenNumber}) ₹${calc.totalAmount} via ${paymentMode}`,
    });

    res.status(201).json({ invoice, tokenNumber: shift.lastTokenNumber, upiQrString });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
