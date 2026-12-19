const router = require("express").Router();
const GSTInvoice = require("../models/GSTInvoice");
const GSTReturn = require("../models/GSTReturn");
const PurchaseBill = require("../models/PurchaseBill");
const Customer = require("../models/Customer");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const { protect, authorize, checkInvoiceLimit } = require("../middleware/auth");
const {
  generateInvoiceNumber,
  calcGST,
  parsePeriod,
  getCurrentFY,
} = require("../utils/helpers");
const {
  resolveTaxMode,
  resolveDocumentType,
  calculateDocumentTotals,
  validateGSTIN,
  generateUpiQrPayload,
} = require("../utils/taxEngine");
const {
  deductStockForInvoice,
  reverseStockForInvoice,
  recordKhataEntry,
  logAudit,
} = require("../services/invoiceService");
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");

// GET /api/gst/dashboard
router.get("/dashboard", protect, async (req, res) => {
  try {
    const tid = req.tenant._id;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfFY =
      now.getMonth() >= 3
        ? new Date(now.getFullYear(), 3, 1)
        : new Date(now.getFullYear() - 1, 3, 1);

    const [monthAgg, fyAgg, pendingAgg, todayAgg, khataAgg, counts] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            status: { $ne: "CANCELLED" },
            invoiceType: { $nin: ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"] },
            invoiceDate: { $gte: startOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" },
            cgst: { $sum: "$cgstAmount" },
            sgst: { $sum: "$sgstAmount" },
            igst: { $sum: "$igstAmount" },
          },
        },
      ]),
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            status: { $ne: "CANCELLED" },
            invoiceType: { $nin: ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"] },
            invoiceDate: { $gte: startOfFY },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" },
            cgst: { $sum: "$cgstAmount" },
            sgst: { $sum: "$sgstAmount" },
            igst: { $sum: "$igstAmount" },
          },
        },
      ]),
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            paymentStatus: { $in: ["PENDING", "PARTIAL"] },
            status: { $ne: "CANCELLED" },
            invoiceType: { $nin: ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"] },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
            paid: { $sum: "$paidAmount" },
          },
        },
      ]),
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            status: { $ne: "CANCELLED" },
            invoiceType: { $nin: ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"] },
            invoiceDate: { $gte: startOfToday },
          },
        },
        {
          $project: {
            totalAmount: 1,
            paidAmount: 1,
            payments: 1,
          },
        },
      ]),
      Customer.aggregate([
        { $match: { tenantId: tid, isActive: true, khataBalance: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: "$khataBalance" } } },
      ]),
      Promise.all([
        GSTInvoice.countDocuments({
          tenantId: tid,
          status: { $ne: "CANCELLED" },
        }),
        GSTInvoice.countDocuments({ tenantId: tid, status: "DRAFT" }),
        GSTReturn.countDocuments({ tenantId: tid, status: "FILED" }),
        GSTReturn.countDocuments({ tenantId: tid, status: "NOT_FILED" }),
      ]),
    ]);

    let todayCash = 0;
    let todayUpi = 0;
    let todayBankCard = 0;
    let todayTotal = 0;
    for (const inv of todayAgg) {
      todayTotal += inv.totalAmount || 0;
      for (const pay of inv.payments || []) {
        if (pay.mode === "CASH") todayCash += pay.amount || 0;
        else if (pay.mode === "UPI") todayUpi += pay.amount || 0;
        else if (["BANK", "CARD", "CHEQUE"].includes(pay.mode)) todayBankCard += pay.amount || 0;
      }
    }

    const m = monthAgg[0] || {};
    const fy = fyAgg[0] || {};
    const p = pendingAgg[0] || {};

    res.json({
      gstType: req.tenant.gstType || "REGULAR",
      industryProfile: req.tenant.industryProfile || "GENERAL",
      isGstEnabled: !["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(req.tenant.gstType),
      todayTotal: +todayTotal.toFixed(2),
      todayCash: +todayCash.toFixed(2),
      todayUpi: +todayUpi.toFixed(2),
      todayBankCard: +todayBankCard.toFixed(2),
      todayBills: todayAgg.length,
      totalKhataReceivable: +(khataAgg[0]?.total || 0).toFixed(2),
      monthRevenue: m.revenue || 0,
      monthGST: (m.cgst || 0) + (m.sgst || 0) + (m.igst || 0),
      fyRevenue: fy.revenue || 0,
      fyGST: (fy.cgst || 0) + (fy.sgst || 0) + (fy.igst || 0),
      pendingReceivables: (p.total || 0) - (p.paid || 0),
      totalInvoices: counts[0],
      draftInvoices: counts[1],
      returnsFiled: counts[2],
      returnsPending: counts[3],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gst/invoices
router.post("/invoices", protect, checkInvoiceLimit, async (req, res) => {
  try {
    const {
      customerId,
      customerName,
      invoiceType,
      taxMode: requestedTaxMode,
      invoiceDate,
      dueDate,
      placeOfSupply,
      reverseCharge,
      withPaymentOfTax,
      discountAmount = 0,
      tdsRate = 0,
      challanStockAction = "NONE",
      originalInvoiceId,
      orderMode = "STANDARD",
      tableNumber,
      tokenNumber,
      paymentMode,
      paidAmount: requestedPaidAmount,
      status: requestedStatus,
      exportDetails,
      lineItems,
      notes,
      terms,
    } = req.body;
    if (!lineItems?.length)
      return res
        .status(400)
        .json({ message: "At least one line item required" });

    const docDate = invoiceDate ? new Date(invoiceDate) : new Date();
    if (req.tenant.settings?.lockedBeforeDate && docDate < new Date(req.tenant.settings.lockedBeforeDate)) {
      return res.status(403).json({
        message: `Period locked before ${new Date(req.tenant.settings.lockedBeforeDate).toLocaleDateString("en-IN")}. Cannot create backdated documents.`,
      });
    }

    const customer = customerId
      ? await Customer.findOne({ _id: customerId, tenantId: req.tenant._id })
      : null;
    if (customer?.gstin) {
      const gstCheck = validateGSTIN(customer.gstin);
      if (!gstCheck.valid) {
        return res.status(400).json({ message: `Customer GSTIN invalid: ${gstCheck.error}` });
      }
    }

    const effectiveTaxMode = resolveTaxMode(req.tenant, requestedTaxMode, invoiceType);
    const effectiveDocType = resolveDocumentType(effectiveTaxMode, invoiceType);
    const calc = calculateDocumentTotals({
      taxMode: effectiveTaxMode,
      documentType: effectiveDocType,
      tenantState: req.tenant.state || "",
      tenantGstin: req.tenant.gstin || "",
      placeOfSupply: placeOfSupply || customer?.state || req.tenant.state || "Counter",
      customerState: customer?.state || "",
      customerGstin: customer?.gstin || "",
      lineItems,
      discountAmount,
      roundOffMode: req.tenant.settings?.roundOffMode || "AUTO",
      reverseCharge: Boolean(reverseCharge),
      withPaymentOfTax: Boolean(withPaymentOfTax || exportDetails?.withPaymentOfTax),
      tdsRate,
    });

    const invoiceNumber = await generateInvoiceNumber(
      req.tenant,
      effectiveDocType,
      {
        date: invoiceDate ? new Date(invoiceDate) : new Date(),
        simpleCounter: Boolean(req.tenant.settings?.simpleCounterMode),
      },
    );

    const upiQrString = req.tenant.upiId
      ? generateUpiQrPayload({
          upiId: req.tenant.upiId,
          payeeName: req.tenant.upiName || req.tenant.companyName,
          amount: calc.netPayable,
          txnRef: invoiceNumber,
          note: `Bill ${invoiceNumber}`,
        })
      : "";

    const initialPayments = [];
    let paidAmount = 0;
    let paymentStatus = "PENDING";
    let status = requestedStatus || (effectiveDocType === "CASH_MEMO" ? "CONFIRMED" : "DRAFT");

    if (paymentMode && paymentMode !== "KHATA") {
      const amt = requestedPaidAmount !== undefined ? Number(requestedPaidAmount) : calc.netPayable;
      if (amt > 0) {
        initialPayments.push({
          amount: amt,
          mode: paymentMode,
          date: invoiceDate ? new Date(invoiceDate) : new Date(),
          createdBy: req.user._id,
        });
        paidAmount = amt;
        paymentStatus = amt >= calc.netPayable ? "PAID" : "PARTIAL";
        if (paymentStatus === "PAID") status = "PAID";
      }
    }

    const invoice = await GSTInvoice.create({
      tenantId: req.tenant._id,
      branchId: req.user.branchId,
      customerId: customerId || null,
      customerName: customerName || customer?.name || "Walk-in Customer",
      invoiceNumber,
      financialYear: req.tenant.currentFY || getCurrentFY(),
      invoiceType: effectiveDocType,
      taxMode: effectiveTaxMode,
      invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
      dueDate: dueDate ? new Date(dueDate) : null,
      placeOfSupply: calc.resolvedPlaceOfSupply || "Counter",
      reverseCharge: calc.reverseCharge,
      rcmTaxAmount: calc.rcmTaxAmount,
      challanStockAction,
      originalInvoiceId: originalInvoiceId || null,
      orderMode,
      tableNumber,
      tokenNumber,
      exportDetails,
      subTotal: calc.subTotal,
      cgstAmount: calc.cgstAmount,
      sgstAmount: calc.sgstAmount,
      igstAmount: calc.igstAmount,
      cessAmount: calc.cessAmount,
      discountAmount: calc.discountAmount,
      totalAmount: calc.totalAmount,
      roundOff: calc.roundOff,
      tdsRate: calc.tdsRate,
      tdsAmount: calc.tdsAmount,
      netPayable: calc.netPayable,
      upiQrString,
      status,
      paymentStatus,
      paidAmount,
      payments: initialPayments,
      lineItems: calc.lineItems,
      notes,
      terms,
      createdBy: req.user._id,
    });

    // Stock deduction if confirmed/cash memo or delivery challan with DEDUCT
    const shouldDeductStock =
      (["CONFIRMED", "PAID"].includes(status) &&
        ["TAX_INVOICE", "BILL_OF_SUPPLY", "CASH_MEMO"].includes(effectiveDocType)) ||
      (effectiveDocType === "DELIVERY_CHALLAN" && challanStockAction === "DEDUCT");

    if (shouldDeductStock) {
      await deductStockForInvoice(invoice, req.user._id, invoice.customerName);
    }

    // Khata debit if sold on udhaar
    if (paymentMode === "KHATA" && customerId) {
      await recordKhataEntry({
        tenantId: req.tenant._id,
        customerId,
        type: "DEBIT",
        amount: calc.netPayable,
        mode: "KHATA",
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        notes: `${effectiveDocType} ${invoice.invoiceNumber}`,
        userId: req.user._id,
      });
    }

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "INVOICE_CREATED",
      entityId: invoice._id,
      description: `Created ${effectiveDocType} ${invoice.invoiceNumber} (${effectiveTaxMode}) ₹${calc.totalAmount}`,
      newData: { invoiceNumber: invoice.invoiceNumber, taxMode: effectiveTaxMode, totalAmount: calc.totalAmount },
    });

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/invoices
router.get("/invoices", protect, async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      from,
      to,
      customerId,
      page = 1,
      limit = 20,
    } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (customerId) filter.customerId = customerId;
    if (from || to) {
      filter.invoiceDate = {};
      if (from) filter.invoiceDate.$gte = new Date(from);
      if (to) filter.invoiceDate.$lte = new Date(to);
    }

    const [invoices, total] = await Promise.all([
      GSTInvoice.find(filter)
        .populate("customerId", "name gstin")
        .sort({ invoiceDate: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      GSTInvoice.countDocuments(filter),
    ]);

    res.json({ invoices, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/invoices/export — must be before /:id
router.get("/invoices/export", protect, async (req, res) => {
  try {
    const { from, to, status } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;
    if (from || to) {
      filter.invoiceDate = {};
      if (from) filter.invoiceDate.$gte = new Date(from);
      if (to) filter.invoiceDate.$lte = new Date(to);
    }
    const invoices = await GSTInvoice.find(filter)
      .populate("customerId", "name gstin state")
      .sort({ invoiceDate: -1 })
      .limit(5000);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "NestGST";
    const sheet = workbook.addWorksheet("Invoices");

    sheet.columns = [
      { header: "Invoice #", key: "invoiceNumber", width: 18 },
      { header: "Date", key: "date", width: 13 },
      { header: "Customer", key: "customer", width: 30 },
      { header: "Customer GSTIN", key: "gstin", width: 20 },
      { header: "Type", key: "type", width: 16 },
      { header: "Sub Total (₹)", key: "subTotal", width: 15 },
      { header: "CGST (₹)", key: "cgst", width: 13 },
      { header: "SGST (₹)", key: "sgst", width: 13 },
      { header: "IGST (₹)", key: "igst", width: 13 },
      { header: "Total (₹)", key: "total", width: 14 },
      { header: "Status", key: "status", width: 14 },
      { header: "Payment", key: "payment", width: 14 },
      { header: "Paid (₹)", key: "paid", width: 13 },
      { header: "Balance (₹)", key: "balance", width: 14 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF024BAB" },
    };
    headerRow.alignment = { vertical: "middle" };

    invoices.forEach((inv) => {
      const balance = inv.totalAmount - (inv.paidAmount || 0);
      const row = sheet.addRow({
        invoiceNumber: inv.invoiceNumber,
        date: new Date(inv.invoiceDate).toLocaleDateString("en-IN"),
        customer: inv.customerId?.name || "—",
        gstin: inv.customerId?.gstin || "—",
        type: inv.invoiceType.replace(/_/g, " "),
        subTotal: +inv.subTotal.toFixed(2),
        cgst: +inv.cgstAmount.toFixed(2),
        sgst: +inv.sgstAmount.toFixed(2),
        igst: +inv.igstAmount.toFixed(2),
        total: +inv.totalAmount.toFixed(2),
        status: inv.status,
        payment: inv.paymentStatus,
        paid: +(inv.paidAmount || 0).toFixed(2),
        balance: +balance.toFixed(2),
      });
      if (balance > 0 && inv.paymentStatus !== "PAID") {
        row.getCell("balance").font = { color: { argb: "FFCC0000" } };
      }
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoices-${Date.now()}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/outstanding
router.get("/outstanding", protect, async (req, res) => {
  try {
    const today = new Date();
    const invoices = await GSTInvoice.find({
      tenantId: req.tenant._id,
      paymentStatus: { $in: ["PENDING", "PARTIAL"] },
      status: { $ne: "CANCELLED" },
    })
      .populate("customerId", "name gstin mobile")
      .sort({ invoiceDate: 1 });

    const buckets = {
      current: [],
      days30: [],
      days60: [],
      days90: [],
      over90: [],
    };
    const totals = { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 };

    invoices.forEach((inv) => {
      const balance = +(inv.totalAmount - (inv.paidAmount || 0)).toFixed(2);
      const dueDate = inv.dueDate || inv.invoiceDate;
      const age = Math.floor((today - new Date(dueDate)) / 86400000);
      const row = {
        _id: inv._id,
        invoiceNumber: inv.invoiceNumber,
        customer: inv.customerId?.name || "—",
        mobile: inv.customerId?.mobile || "",
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount || 0,
        balance,
        age,
        paymentStatus: inv.paymentStatus,
      };
      if (age <= 0) {
        buckets.current.push(row);
        totals.current += balance;
      } else if (age <= 30) {
        buckets.days30.push(row);
        totals.days30 += balance;
      } else if (age <= 60) {
        buckets.days60.push(row);
        totals.days60 += balance;
      } else if (age <= 90) {
        buckets.days90.push(row);
        totals.days90 += balance;
      } else {
        buckets.over90.push(row);
        totals.over90 += balance;
      }
    });

    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);
    res.json({ buckets, totals, grandTotal, totalInvoices: invoices.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/invoices/:id
router.get("/invoices/:id", protect, async (req, res) => {
  try {
    const invoice = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    })
      .populate("customerId")
      .populate("branchId", "name gstin address")
      .populate("lineItems.productId", "name sku")
      .populate("createdBy", "name");
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/gst/invoices/:id — edit draft/sent invoice
router.put("/invoices/:id", protect, async (req, res) => {
  try {
    const invoice = await GSTInvoice.findOne({ _id: req.params.id, tenantId: req.tenant._id });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    if (["PAID", "CANCELLED"].includes(invoice.status))
      return res.status(400).json({ message: `Cannot edit a ${invoice.status.toLowerCase()} invoice` });
    if (invoice.paymentStatus === "PAID")
      return res.status(400).json({ message: "Cannot edit an invoice that has been fully paid" });

    const { customerId, invoiceDate, dueDate, placeOfSupply, lineItems, notes, discount } = req.body;

    // Recalculate totals from line items
    let subTotal = 0, cgstAmount = 0, sgstAmount = 0, igstAmount = 0;
    const processedItems = (lineItems || invoice.lineItems).map((item) => {
      const taxable = +(item.quantity * item.rate).toFixed(2);
      const gstAmt = +((taxable * (item.gstRate || 0)) / 100).toFixed(2);
      const isIGST = item.igst > 0 || (item.cgst === 0 && item.sgst === 0 && item.igst > 0);
      subTotal += taxable;
      if (isIGST) { igstAmount += gstAmt; }
      else { cgstAmount += +(gstAmt / 2).toFixed(2); sgstAmount += +(gstAmt / 2).toFixed(2); }
      return { ...item, taxableAmount: taxable };
    });

    const discountAmount = +(discount || 0);
    const totalAmount = +(subTotal + cgstAmount + sgstAmount + igstAmount - discountAmount).toFixed(2);

    Object.assign(invoice, {
      ...(customerId && { customerId }),
      ...(invoiceDate && { invoiceDate: new Date(invoiceDate) }),
      ...(dueDate && { dueDate: new Date(dueDate) }),
      ...(placeOfSupply && { placeOfSupply }),
      ...(lineItems && { lineItems: processedItems }),
      ...(notes !== undefined && { notes }),
      subTotal: +subTotal.toFixed(2),
      cgstAmount: +cgstAmount.toFixed(2),
      sgstAmount: +sgstAmount.toFixed(2),
      igstAmount: +igstAmount.toFixed(2),
      discountAmount,
      totalAmount,
    });

    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/gst/invoices/:id/status
router.put(
  "/invoices/:id/status",
  protect,
  authorize("COMPANY_OWNER", "ADMIN", "ACCOUNTANT", "SALES_MANAGER", "BRANCH_MANAGER"),
  async (req, res) => {
  try {
    const { status, cancelledReason } = req.body;
    const invoice = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    }).populate("customerId", "name");
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const prevStatus = invoice.status;
    invoice.status = status;
    if (status === "CANCELLED") {
      invoice.cancelledAt = new Date();
      invoice.cancelledReason = cancelledReason || "Cancelled by user";
      invoice.cancelledBy = req.user._id;
    }
    await invoice.save();

    const partyName = invoice.customerId?.name || invoice.customerName || "Customer";

    // Deduct stock when moving from DRAFT → CONFIRMED
    const isStockDoc =
      ["TAX_INVOICE", "BILL_OF_SUPPLY", "CASH_MEMO"].includes(invoice.invoiceType) ||
      (invoice.invoiceType === "DELIVERY_CHALLAN" && invoice.challanStockAction === "DEDUCT");

    if (prevStatus === "DRAFT" && status === "CONFIRMED" && isStockDoc && !invoice.stockDeducted) {
      await deductStockForInvoice(invoice, req.user._id, partyName);
    }

    // Reverse stock on cancellation (cancelled-number retention preserved)
    if (status === "CANCELLED" && prevStatus !== "CANCELLED" && invoice.stockDeducted) {
      await reverseStockForInvoice(invoice, req.user._id, partyName);
    }

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: status === "CANCELLED" ? "INVOICE_CANCELLED" : "INVOICE_STATUS_CHANGED",
      entityId: invoice._id,
      description: `${invoice.invoiceNumber}: ${prevStatus} -> ${status}${cancelledReason ? ` (${cancelledReason})` : ""}`,
      oldData: { status: prevStatus },
      newData: { status, cancelledReason },
    });

    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gst/invoices/:id/convert — 1-click convert Quotation/Proforma/Challan -> Invoice
router.post("/invoices/:id/convert", protect, checkInvoiceLimit, async (req, res) => {
  try {
    const source = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    });
    if (!source) return res.status(404).json({ message: "Source document not found" });
    if (!["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"].includes(source.invoiceType)) {
      return res.status(400).json({ message: "Only Quotation, Proforma, or Delivery Challan can be converted" });
    }

    const effectiveTaxMode = resolveTaxMode(req.tenant, req.body.taxMode || source.taxMode);
    const targetType = req.body.targetType || resolveDocumentType(effectiveTaxMode);
    const invoiceNumber = await generateInvoiceNumber(req.tenant, targetType, {
      date: new Date(),
      simpleCounter: Boolean(req.tenant.settings?.simpleCounterMode),
    });

    const converted = await GSTInvoice.create({
      tenantId: req.tenant._id,
      branchId: source.branchId,
      customerId: source.customerId,
      customerName: source.customerName,
      invoiceNumber,
      financialYear: req.tenant.currentFY || getCurrentFY(),
      invoiceType: targetType,
      taxMode: effectiveTaxMode,
      invoiceDate: new Date(),
      placeOfSupply: source.placeOfSupply,
      reverseCharge: source.reverseCharge,
      convertedFromId: source._id,
      subTotal: source.subTotal,
      cgstAmount: source.cgstAmount,
      sgstAmount: source.sgstAmount,
      igstAmount: source.igstAmount,
      cessAmount: source.cessAmount,
      discountAmount: source.discountAmount,
      totalAmount: source.totalAmount,
      roundOff: source.roundOff,
      tdsRate: source.tdsRate,
      tdsAmount: source.tdsAmount,
      netPayable: source.netPayable || source.totalAmount,
      lineItems: source.lineItems,
      notes: source.notes,
      terms: source.terms,
      status: "CONFIRMED",
      stockDeducted: source.stockDeducted, // carry over if challan already deducted stock
      createdBy: req.user._id,
    });

    if (!source.stockDeducted) {
      await deductStockForInvoice(converted, req.user._id, converted.customerName || "Customer");
    }

    source.status = "CONFIRMED";
    await source.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "DOCUMENT_CONVERTED",
      entityId: converted._id,
      description: `Converted ${source.invoiceType} ${source.invoiceNumber} -> ${targetType} ${converted.invoiceNumber}`,
    });

    res.status(201).json(converted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gst/invoices/:id/einvoice — e-Invoice IRN/QR readiness hook (gated to GST-registered)
router.post("/invoices/:id/einvoice", protect, async (req, res) => {
  try {
    if (["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(req.tenant.gstType)) {
      return res.status(400).json({ message: "e-Invoice is only applicable for Regular / SEZ / Export GST-registered businesses" });
    }
    const invoice = await GSTInvoice.findOne({ _id: req.params.id, tenantId: req.tenant._id });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const crypto = require("crypto");
    const irn = crypto
      .createHash("sha256")
      .update(`${req.tenant.gstin || ""}|${invoice.invoiceNumber}|${invoice.financialYear || ""}`)
      .digest("hex");
    const ackNo = String(Date.now()).slice(-15);

    invoice.eInvoiceNumber = irn;
    invoice.eInvoiceAckNo = ackNo;
    invoice.eInvoice = {
      irn,
      ackNo,
      ackDate: new Date(),
      qrCode: `GSTIN:${req.tenant.gstin}|IRN:${irn.slice(0, 16)}|INV:${invoice.invoiceNumber}|VAL:${invoice.totalAmount}`,
      status: "GENERATED",
    };
    await invoice.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "EINVOICE_GENERATED",
      entityId: invoice._id,
      description: `Generated e-Invoice IRN for ${invoice.invoiceNumber}`,
    });

    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gst/invoices/:id/ewaybill — e-Way Bill readiness hook
router.post("/invoices/:id/ewaybill", protect, async (req, res) => {
  try {
    const invoice = await GSTInvoice.findOne({ _id: req.params.id, tenantId: req.tenant._id });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const { vehicleNo, transporterName, distanceKm = 50 } = req.body;
    const ewbNo = `EWB${String(Date.now()).slice(-9)}`;
    const validDays = Math.max(1, Math.ceil(Number(distanceKm) / 200));
    const validUpto = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000);

    invoice.eWayBillNumber = ewbNo;
    invoice.eWayBill = {
      ewbNo,
      validUpto,
      vehicleNo,
      transporterName,
      distanceKm: Number(distanceKm),
      status: "GENERATED",
    };
    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/invoices/:id/thermal — 58mm/80mm thermal receipt payload
router.get("/invoices/:id/thermal", protect, async (req, res) => {
  try {
    const invoice = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    })
      .populate("customerId", "name mobile gstin")
      .populate("branchId", "name address city state pincode mobile")
      .populate("createdBy", "name");
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const isNonGst = ["NON_GST", "COMPOSITION", "EXEMPT"].includes(invoice.taxMode);
    const branch = invoice.branchId;
    const addrParts = [
      branch?.address || req.tenant.address,
      branch?.city || req.tenant.city,
      branch?.state || req.tenant.state,
      branch?.pincode || req.tenant.pincode,
    ].filter(Boolean);

    res.json({
      template: req.tenant.settings?.printTemplate || "THERMAL_80MM",
      business: {
        name: req.tenant.companyName,
        branchName: branch?.name || "Main Counter",
        location: addrParts.join(", "),
        address: branch?.address || req.tenant.address,
        city: branch?.city || req.tenant.city,
        state: branch?.state || req.tenant.state,
        pincode: branch?.pincode || req.tenant.pincode,
        mobile: branch?.mobile || req.tenant.mobile,
        gstin: isNonGst ? null : req.tenant.gstin,
        upiId: req.tenant.upiId || null,
      },
      documentTitle:
        invoice.invoiceType === "CASH_MEMO"
          ? "CASH MEMO"
          : invoice.invoiceType === "BILL_OF_SUPPLY"
            ? "BILL OF SUPPLY"
            : invoice.invoiceType.replace(/_/g, " "),
      taxMode: invoice.taxMode,
      invoiceNumber: invoice.invoiceNumber,
      tokenNumber: invoice.tokenNumber,
      orderMode: invoice.orderMode || "COUNTER",
      tableNumber: invoice.tableNumber || null,
      date: invoice.createdAt || invoice.invoiceDate,
      cashier: invoice.createdBy?.name || req.user.name,
      customer: invoice.customerId?.name || invoice.customerName || "Walk-in",
      customerMobile: invoice.customerId?.mobile || null,
      customerGstin: invoice.customerId?.gstin || null,
      items: invoice.lineItems.map((i) => ({
        name: i.description,
        qty: i.quantity,
        unit: i.unit,
        rate: i.rate,
        modifiers: i.modifiers || [],
        total: i.total,
      })),
      subTotal: invoice.subTotal,
      discountAmount: invoice.discountAmount || 0,
      cgstAmount: isNonGst ? 0 : invoice.cgstAmount || 0,
      sgstAmount: isNonGst ? 0 : invoice.sgstAmount || 0,
      igstAmount: isNonGst ? 0 : invoice.igstAmount || 0,
      taxTotal: isNonGst ? 0 : +(invoice.cgstAmount + invoice.sgstAmount + invoice.igstAmount).toFixed(2),
      roundOff: invoice.roundOff || 0,
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount || 0,
      paymentStatus: invoice.paymentStatus,
      paymentModes: (invoice.payments || []).map((p) => p.mode),
      upiQrString: invoice.upiQrString,
      isNonGst,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gst/invoices/:id/payment
router.post("/invoices/:id/payment", protect, async (req, res) => {
  try {
    const { amount, mode, reference, date, notes } = req.body;
    const invoice = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    invoice.payments.push({
      amount,
      mode,
      reference,
      date: date ? new Date(date) : new Date(),
      notes,
      createdBy: req.user._id,
    });
    invoice.paidAmount = invoice.payments.reduce((s, p) => s + p.amount, 0);
    invoice.paymentStatus =
      invoice.paidAmount >= invoice.totalAmount
        ? "PAID"
        : invoice.paidAmount > 0
          ? "PARTIAL"
          : "PENDING";
    if (invoice.paymentStatus === "PAID") invoice.status = "PAID";
    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/invoices/:id/pdf
router.get("/invoices/:id/pdf", protect, async (req, res) => {
  try {
    const invoice = await GSTInvoice.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    })
      .populate("customerId")
      .populate("branchId", "name gstin address city state pincode");
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const tenant = req.tenant;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${invoice.invoiceNumber}.pdf"`,
    );

    const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true });
    doc.pipe(res);

    const W = 515; // usable width (595 - 2*40)
    const blue = "#024BAB";

    // ── Header band ──────────────────────────────────────────────────
    doc.rect(40, 40, W, 60).fill(blue);
    doc
      .fillColor("white")
      .font("Helvetica-Bold")
      .fontSize(16)
      .text(tenant.companyName, 50, 52, { width: 280 });
    doc
      .font("Helvetica")
      .fontSize(8)
      .text(`GSTIN: ${tenant.gstin}`, 50, 72)
      .text(
        [tenant.address, tenant.city, tenant.state].filter(Boolean).join(", "),
        50,
        83,
      );

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .text("TAX INVOICE", 330, 52, { width: 215, align: "right" });
    doc
      .font("Helvetica")
      .fontSize(8)
      .text(`Invoice No: ${invoice.invoiceNumber}`, 330, 72, {
        width: 215,
        align: "right",
      })
      .text(
        `Date: ${new Date(invoice.invoiceDate).toLocaleDateString("en-IN")}`,
        330,
        83,
        { width: 215, align: "right" },
      );

    // ── Bill To ───────────────────────────────────────────────────────
    doc
      .fillColor("black")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("BILL TO:", 40, 115);
    if (invoice.customerId) {
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(invoice.customerId.name, 40, 127);
      doc
        .font("Helvetica")
        .fontSize(8)
        .text(`GSTIN: ${invoice.customerId.gstin || "Unregistered"}`, 40, 139)
        .text(
          [
            invoice.customerId.address,
            invoice.customerId.city,
            invoice.customerId.state,
          ]
            .filter(Boolean)
            .join(", "),
          40,
          150,
        );
    }

    if (invoice.dueDate) {
      doc
        .font("Helvetica")
        .fontSize(8)
        .text(
          `Due Date: ${new Date(invoice.dueDate).toLocaleDateString("en-IN")}`,
          330,
          127,
          { width: 215, align: "right" },
        );
    }
    doc.text(`Place of Supply: ${invoice.placeOfSupply}`, 330, 139, {
      width: 215,
      align: "right",
    });

    // ── Line Items Table ──────────────────────────────────────────────
    const tTop = 175;
    doc.rect(40, tTop, W, 16).fill("#EFF5FF");
    doc.fillColor("black").font("Helvetica-Bold").fontSize(7.5);
    const cols = {
      num: 40,
      desc: 60,
      hsn: 260,
      qty: 305,
      rate: 340,
      taxable: 390,
      gst: 440,
      total: 480,
    };
    const hY = tTop + 4;
    doc.text("#", cols.num, hY, { width: 18 });
    doc.text("Description / Item", cols.desc, hY, { width: 195 });
    doc.text("HSN", cols.hsn, hY, { width: 42 });
    doc.text("Qty", cols.qty, hY, { width: 33 });
    doc.text("Rate", cols.rate, hY, { width: 47 });
    doc.text("Taxable", cols.taxable, hY, { width: 47 });
    doc.text("GST", cols.gst, hY, { width: 37 });
    doc.text("Total", cols.total, hY, { width: 55, align: "right" });

    let y = tTop + 18;
    doc.font("Helvetica").fontSize(8);
    invoice.lineItems.forEach((item, i) => {
      const gst = +(item.cgst + item.sgst + item.igst).toFixed(2);
      const rowH = 16;
      if (i % 2 === 1)
        doc
          .rect(40, y - 2, W, rowH)
          .fill("#FAFAFA")
          .stroke("white");
      doc.fillColor("black");
      doc.text(String(i + 1), cols.num, y, { width: 18 });
      doc.text(item.description, cols.desc, y, { width: 195 });
      doc.text(item.hsnSac || "—", cols.hsn, y, { width: 42 });
      doc.text(String(item.quantity), cols.qty, y, { width: 33 });
      doc.text(`${item.rate.toFixed(2)}`, cols.rate, y, { width: 47 });
      doc.text(`${item.taxableAmount.toFixed(2)}`, cols.taxable, y, {
        width: 47,
      });
      doc.text(`${gst.toFixed(2)}`, cols.gst, y, { width: 37 });
      doc.text(`${item.total.toFixed(2)}`, cols.total, y, {
        width: 55,
        align: "right",
      });
      y += rowH;
    });

    // ── Totals ────────────────────────────────────────────────────────
    doc
      .moveTo(40, y + 4)
      .lineTo(555, y + 4)
      .strokeColor("#CCCCCC")
      .lineWidth(0.5)
      .stroke();
    y += 12;
    const rLabel = 390,
      rVal = 500;
    const addRow = (label, value, bold = false) => {
      if (bold) {
        doc.font("Helvetica-Bold").fontSize(9.5);
      } else {
        doc.font("Helvetica").fontSize(8.5);
      }
      doc.fillColor("black").text(label, rLabel, y, { width: 105 });
      doc.text(`Rs. ${value.toFixed(2)}`, rVal, y, {
        width: 55,
        align: "right",
      });
      y += bold ? 16 : 14;
    };
    addRow("Sub Total:", invoice.subTotal);
    if (invoice.cgstAmount > 0) addRow("CGST:", invoice.cgstAmount);
    if (invoice.sgstAmount > 0) addRow("SGST:", invoice.sgstAmount);
    if (invoice.igstAmount > 0) addRow("IGST:", invoice.igstAmount);
    if (invoice.roundOff && invoice.roundOff !== 0)
      addRow("Round Off:", invoice.roundOff);
    doc
      .moveTo(rLabel, y - 2)
      .lineTo(555, y - 2)
      .strokeColor("#024BAB")
      .lineWidth(0.8)
      .stroke();
    y += 2;
    addRow("TOTAL AMOUNT:", invoice.totalAmount, true);

    // ── Payment info ──────────────────────────────────────────────────
    y += 6;
    const balance = invoice.totalAmount - (invoice.paidAmount || 0);
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor(balance > 0 ? "#CC0000" : "#008800")
      .text(
        `Payment Status: ${invoice.paymentStatus}   Paid: Rs.${(invoice.paidAmount || 0).toFixed(2)}   Balance Due: Rs.${balance.toFixed(2)}`,
        40,
        y,
      );

    // ── Notes ─────────────────────────────────────────────────────────
    if (invoice.notes) {
      y += 18;
      doc
        .fillColor("black")
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("Notes:", 40, y);
      doc
        .font("Helvetica")
        .fontSize(8)
        .text(invoice.notes, 40, y + 12, { width: 340 });
    }

    // ── Footer ────────────────────────────────────────────────────────
    const pageH = doc.page.height;
    doc
      .moveTo(370, pageH - 85)
      .lineTo(555, pageH - 85)
      .strokeColor("#000000")
      .lineWidth(0.5)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("black")
      .text("Authorised Signatory", 370, pageH - 78, {
        width: 185,
        align: "center",
      })
      .text(
        "Generated by NestGST · This is a computer generated invoice.",
        40,
        pageH - 50,
        { width: W, align: "center" },
      );

    doc.end();
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/gstr1?period=May&fy=2025-2026
router.get("/gstr1", protect, async (req, res) => {
  try {
    if (["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(req.tenant.gstType)) {
      return res.json({
        applicable: false,
        gstType: req.tenant.gstType,
        message: `GSTR-1 is not applicable in ${req.tenant.gstType} mode.`,
        b2b: [],
        b2cs: [],
        hsnSummary: [],
        summary: { totalInvoices: 0, totalTaxable: 0, totalIGST: 0, totalCGST: 0, totalSGST: 0, totalCess: 0, totalTax: 0 },
      });
    }
    const { period, fy } = req.query;
    if (!period || !fy)
      return res.status(400).json({ message: "period and fy required" });
    const { from, to } = parsePeriod(period, fy);

    const invoices = await GSTInvoice.find({
      tenantId: req.tenant._id,
      invoiceDate: { $gte: from, $lte: to },
      invoiceType: { $in: ["TAX_INVOICE", "CREDIT_NOTE", "DEBIT_NOTE"] },
      status: { $ne: "CANCELLED" },
    }).populate("customerId", "name gstin state");

    const b2b = {};
    const b2cs = [];
    let b2csTaxable = 0,
      b2csIGST = 0;

    invoices.forEach((inv) => {
      if (inv.customerId?.gstin) {
        const gstin = inv.customerId.gstin;
        if (!b2b[gstin])
          b2b[gstin] = { gstin, name: inv.customerId.name, invoices: [] };
        b2b[gstin].invoices.push({
          num: inv.invoiceNumber,
          dt: inv.invoiceDate,
          val: inv.totalAmount,
          pos: inv.placeOfSupply,
          rchrg: inv.reverseCharge ? "Y" : "N",
          inv_typ: "R",
          itms: inv.lineItems.map((li, i) => ({
            num: i + 1,
            itm_det: {
              txval: li.taxableAmount,
              irt: li.gstRate,
              iamt: li.igst,
              camt: li.cgst,
              samt: li.sgst,
              csamt: li.cess,
            },
          })),
        });
      } else {
        b2csTaxable += Number(inv.subTotal);
        b2csIGST += Number(inv.igstAmount);
      }
    });

    const summary = {
      totalInvoices: invoices.length,
      totalTaxable: invoices.reduce((s, i) => s + Number(i.subTotal), 0),
      totalIGST: invoices.reduce((s, i) => s + Number(i.igstAmount), 0),
      totalCGST: invoices.reduce((s, i) => s + Number(i.cgstAmount), 0),
      totalSGST: invoices.reduce((s, i) => s + Number(i.sgstAmount), 0),
      totalCess: invoices.reduce((s, i) => s + Number(i.cessAmount), 0),
    };
    summary.totalTax =
      summary.totalIGST + summary.totalCGST + summary.totalSGST;

    res.json({
      applicable: true,
      period,
      financialYear: fy,
      b2b: Object.values(b2b),
      b2cs: [{ txval: b2csTaxable, iamt: b2csIGST }],
      summary,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/gstr3b
router.get("/gstr3b", protect, async (req, res) => {
  try {
    if (["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(req.tenant.gstType)) {
      return res.json({
        applicable: false,
        gstType: req.tenant.gstType,
        message: `GSTR-3B is not applicable in ${req.tenant.gstType} mode.`,
        section3_1: { taxableSupplies: 0, igst: 0, cgst: 0, sgst: 0 },
        section4: { itcAvailable: { igst: 0, cgst: 0, sgst: 0, total: 0 } },
        section6_1: { netPayable: 0, igstPayable: 0, cgstPayable: 0, sgstPayable: 0 },
      });
    }
    const { period, fy } = req.query;
    if (!period || !fy)
      return res.status(400).json({ message: "period and fy required" });
    const { from, to } = parsePeriod(period, fy);

    const [salesAgg, purchaseAgg] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            invoiceDate: { $gte: from, $lte: to },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: null,
            taxable: { $sum: "$subTotal" },
            igst: { $sum: "$igstAmount" },
            cgst: { $sum: "$cgstAmount" },
            sgst: { $sum: "$sgstAmount" },
          },
        },
      ]),
      PurchaseBill.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            billDate: { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: null,
            taxable: { $sum: "$subTotal" },
            igst: { $sum: "$igstAmount" },
            cgst: { $sum: "$cgstAmount" },
            sgst: { $sum: "$sgstAmount" },
          },
        },
      ]),
    ]);

    const s = salesAgg[0] || {};
    const p = purchaseAgg[0] || {};

    const outputTax = (s.igst || 0) + (s.cgst || 0) + (s.sgst || 0);
    const itcTotal = (p.igst || 0) + (p.cgst || 0) + (p.sgst || 0);

    res.json({
      period,
      financialYear: fy,
      section3_1: {
        taxableSupplies: s.taxable || 0,
        igst: s.igst || 0,
        cgst: s.cgst || 0,
        sgst: s.sgst || 0,
      },
      section4: {
        itcAvailable: {
          igst: p.igst || 0,
          cgst: p.cgst || 0,
          sgst: p.sgst || 0,
          total: itcTotal,
        },
      },
      section6_1: {
        netPayable: Math.max(0, outputTax - itcTotal),
        igstPayable: Math.max(0, (s.igst || 0) - (p.igst || 0)),
        cgstPayable: Math.max(0, (s.cgst || 0) - (p.cgst || 0)),
        sgstPayable: Math.max(0, (s.sgst || 0) - (p.sgst || 0)),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gst/customers
router.get("/customers", protect, async (req, res) => {
  try {
    const { q } = req.query;
    const filter = { tenantId: req.tenant._id, isActive: true };
    if (q)
      filter.$or = [
        { name: new RegExp(q, "i") },
        { gstin: new RegExp(q, "i") },
      ];
    const customers = await Customer.find(filter).limit(20);
    res.json(customers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
