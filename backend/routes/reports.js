const router = require("express").Router();
const GSTInvoice = require("../models/GSTInvoice");
const PurchaseBill = require("../models/PurchaseBill");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");
const ExcelJS = require("exceljs");

// ── Helpers ──────────────────────────────────────────────────────────────────

function dateRange(from, to) {
  const now = new Date();
  const fyStart =
    now.getMonth() >= 3
      ? new Date(now.getFullYear(), 3, 1)
      : new Date(now.getFullYear() - 1, 3, 1);
  return {
    fromDate: from ? new Date(from) : fyStart,
    toDate: to ? new Date(to) : now,
  };
}

async function writeExcel(res, sheetName, columns, rows, filename) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "NestGST";
  const ws = wb.addWorksheet(sheetName);
  ws.columns = columns;
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF024BAB" },
  };
  rows.forEach((r) => ws.addRow(r));
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  await wb.xlsx.write(res);
  res.end();
}

// ── Overview Summary (existing, kept) ────────────────────────────────────────

// GET /api/reports/summary?from=&to=
router.get("/summary", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const tid = req.tenant._id;

    const [salesAgg, purchaseAgg, monthly] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            invoiceDate: { $gte: fromDate, $lte: toDate },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" },
            gst: {
              $sum: { $add: ["$cgstAmount", "$sgstAmount", "$igstAmount"] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      PurchaseBill.aggregate([
        {
          $match: { tenantId: tid, billDate: { $gte: fromDate, $lte: toDate } },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
            itc: {
              $sum: { $add: ["$cgstAmount", "$sgstAmount", "$igstAmount"] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            invoiceDate: { $gte: fromDate, $lte: toDate },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$invoiceDate" },
              month: { $month: "$invoiceDate" },
            },
            revenue: { $sum: "$totalAmount" },
            gst: {
              $sum: { $add: ["$cgstAmount", "$sgstAmount", "$igstAmount"] },
            },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
    ]);

    res.json({
      sales: salesAgg[0] || { revenue: 0, gst: 0, count: 0 },
      purchase: purchaseAgg[0] || { total: 0, itc: 0, count: 0 },
      monthly,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/top-customers
router.get("/top-customers", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const top = await GSTInvoice.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          invoiceDate: { $gte: fromDate, $lte: toDate },
          status: { $ne: "CANCELLED" },
        },
      },
      {
        $group: {
          _id: "$customerId",
          total: { $sum: "$totalAmount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "customers",
          localField: "_id",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
    ]);
    res.json(top);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/top-products
router.get("/top-products", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const top = await GSTInvoice.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          invoiceDate: { $gte: fromDate, $lte: toDate },
          status: { $ne: "CANCELLED" },
        },
      },
      { $unwind: "$lineItems" },
      {
        $group: {
          _id: "$lineItems.productId",
          totalQty: { $sum: "$lineItems.quantity" },
          totalRevenue: { $sum: "$lineItems.total" },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
    ]);
    res.json(top);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Sales Reports ─────────────────────────────────────────────────────────────

// GET /api/reports/sales-register?from=&to=&export=1
router.get("/sales-register", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const invoices = await GSTInvoice.find({
      tenantId: req.tenant._id,
      invoiceDate: { $gte: fromDate, $lte: toDate },
      status: { $ne: "CANCELLED" },
    })
      .populate("customerId", "name gstin state")
      .sort({ invoiceDate: -1 })
      .limit(2000);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Sales Register",
        [
          { header: "Invoice #", key: "num", width: 18 },
          { header: "Date", key: "date", width: 12 },
          { header: "Customer", key: "customer", width: 28 },
          { header: "GSTIN", key: "gstin", width: 20 },
          { header: "State", key: "state", width: 16 },
          { header: "Type", key: "type", width: 14 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "CGST (₹)", key: "cgst", width: 12 },
          { header: "SGST (₹)", key: "sgst", width: 12 },
          { header: "IGST (₹)", key: "igst", width: 12 },
          { header: "Total (₹)", key: "total", width: 14 },
          { header: "Status", key: "status", width: 12 },
          { header: "Payment", key: "payment", width: 12 },
          { header: "Paid (₹)", key: "paid", width: 12 },
          { header: "Balance (₹)", key: "balance", width: 14 },
        ],
        invoices.map((inv) => ({
          num: inv.invoiceNumber,
          date: new Date(inv.invoiceDate).toLocaleDateString("en-IN"),
          customer: inv.customerId?.name || "—",
          gstin: inv.customerId?.gstin || "—",
          state: inv.customerId?.state || "—",
          type: inv.invoiceType.replace(/_/g, " "),
          taxable: +inv.subTotal.toFixed(2),
          cgst: +inv.cgstAmount.toFixed(2),
          sgst: +inv.sgstAmount.toFixed(2),
          igst: +inv.igstAmount.toFixed(2),
          total: +inv.totalAmount.toFixed(2),
          status: inv.status,
          payment: inv.paymentStatus,
          paid: +(inv.paidAmount || 0).toFixed(2),
          balance: +(inv.totalAmount - (inv.paidAmount || 0)).toFixed(2),
        })),
        `sales-register-${Date.now()}.xlsx`,
      );
    }

    res.json({
      count: invoices.length,
      rows: invoices.map((inv) => ({
        _id: inv._id,
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
        customer: inv.customerId?.name || "—",
        gstin: inv.customerId?.gstin || "",
        state: inv.customerId?.state || "",
        invoiceType: inv.invoiceType,
        subTotal: inv.subTotal,
        cgstAmount: inv.cgstAmount,
        sgstAmount: inv.sgstAmount,
        igstAmount: inv.igstAmount,
        totalAmount: inv.totalAmount,
        status: inv.status,
        paymentStatus: inv.paymentStatus,
        paidAmount: inv.paidAmount || 0,
        balance: inv.totalAmount - (inv.paidAmount || 0),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/customer-sales?from=&to=&export=1
router.get("/customer-sales", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const rows = await GSTInvoice.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          invoiceDate: { $gte: fromDate, $lte: toDate },
          status: { $ne: "CANCELLED" },
        },
      },
      {
        $group: {
          _id: "$customerId",
          invoiceCount: { $sum: 1 },
          taxable: { $sum: "$subTotal" },
          cgst: { $sum: "$cgstAmount" },
          sgst: { $sum: "$sgstAmount" },
          igst: { $sum: "$igstAmount" },
          total: { $sum: "$totalAmount" },
          paid: { $sum: "$paidAmount" },
        },
      },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: "customers",
          localField: "_id",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
    ]);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Customer Sales",
        [
          { header: "Customer", key: "name", width: 28 },
          { header: "GSTIN", key: "gstin", width: 20 },
          { header: "State", key: "state", width: 16 },
          { header: "Invoices", key: "count", width: 10 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "Total GST (₹)", key: "gst", width: 14 },
          { header: "Total (₹)", key: "total", width: 14 },
          { header: "Paid (₹)", key: "paid", width: 14 },
          { header: "Outstanding (₹)", key: "outstanding", width: 16 },
        ],
        rows.map((r) => ({
          name: r.customer?.name || "Walk-in",
          gstin: r.customer?.gstin || "—",
          state: r.customer?.state || "—",
          count: r.invoiceCount,
          taxable: +r.taxable.toFixed(2),
          gst: +(r.cgst + r.sgst + r.igst).toFixed(2),
          total: +r.total.toFixed(2),
          paid: +r.paid.toFixed(2),
          outstanding: +(r.total - r.paid).toFixed(2),
        })),
        `customer-sales-${Date.now()}.xlsx`,
      );
    }

    res.json(
      rows.map((r) => ({
        customerId: r._id,
        name: r.customer?.name || "Walk-in",
        gstin: r.customer?.gstin || "",
        state: r.customer?.state || "",
        invoiceCount: r.invoiceCount,
        taxable: +r.taxable.toFixed(2),
        cgst: +r.cgst.toFixed(2),
        sgst: +r.sgst.toFixed(2),
        igst: +r.igst.toFixed(2),
        gst: +(r.cgst + r.sgst + r.igst).toFixed(2),
        total: +r.total.toFixed(2),
        paid: +r.paid.toFixed(2),
        outstanding: +(r.total - r.paid).toFixed(2),
      })),
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/state-wise?from=&to=&export=1
router.get("/state-wise", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const rows = await GSTInvoice.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          invoiceDate: { $gte: fromDate, $lte: toDate },
          status: { $ne: "CANCELLED" },
        },
      },
      {
        $group: {
          _id: "$placeOfSupply",
          invoiceCount: { $sum: 1 },
          taxable: { $sum: "$subTotal" },
          cgst: { $sum: "$cgstAmount" },
          sgst: { $sum: "$sgstAmount" },
          igst: { $sum: "$igstAmount" },
          total: { $sum: "$totalAmount" },
        },
      },
      { $sort: { total: -1 } },
    ]);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "State-wise Sales",
        [
          { header: "State (Place of Supply)", key: "state", width: 26 },
          { header: "Invoices", key: "count", width: 10 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "CGST (₹)", key: "cgst", width: 12 },
          { header: "SGST (₹)", key: "sgst", width: 12 },
          { header: "IGST (₹)", key: "igst", width: 12 },
          { header: "Total (₹)", key: "total", width: 14 },
          { header: "Supply Type", key: "supplyType", width: 14 },
        ],
        rows.map((r) => ({
          state: r._id || "Not Set",
          count: r.invoiceCount,
          taxable: +r.taxable.toFixed(2),
          cgst: +r.cgst.toFixed(2),
          sgst: +r.sgst.toFixed(2),
          igst: +r.igst.toFixed(2),
          total: +r.total.toFixed(2),
          supplyType: r.igst > 0 ? "Inter-state" : "Intra-state",
        })),
        `state-wise-${Date.now()}.xlsx`,
      );
    }

    res.json(
      rows.map((r) => ({
        state: r._id || "Not Set",
        invoiceCount: r.invoiceCount,
        taxable: +r.taxable.toFixed(2),
        cgst: +r.cgst.toFixed(2),
        sgst: +r.sgst.toFixed(2),
        igst: +r.igst.toFixed(2),
        total: +r.total.toFixed(2),
        supplyType: r.igst > 0 ? "Inter-state" : "Intra-state",
      })),
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Purchase Reports ──────────────────────────────────────────────────────────

// GET /api/reports/purchase-register?from=&to=&export=1
router.get("/purchase-register", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const bills = await PurchaseBill.find({
      tenantId: req.tenant._id,
      billDate: { $gte: fromDate, $lte: toDate },
    })
      .populate("vendorId", "name gstin state")
      .sort({ billDate: -1 })
      .limit(2000);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Purchase Register",
        [
          { header: "Bill #", key: "num", width: 18 },
          { header: "Date", key: "date", width: 12 },
          { header: "Vendor", key: "vendor", width: 28 },
          { header: "Vendor GSTIN", key: "gstin", width: 20 },
          { header: "State", key: "state", width: 16 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "CGST (₹)", key: "cgst", width: 12 },
          { header: "SGST (₹)", key: "sgst", width: 12 },
          { header: "IGST (₹)", key: "igst", width: 12 },
          { header: "ITC (₹)", key: "itc", width: 12 },
          { header: "Total (₹)", key: "total", width: 14 },
          { header: "Payment", key: "payment", width: 12 },
        ],
        bills.map((b) => ({
          num: b.billNumber || "—",
          date: new Date(b.billDate).toLocaleDateString("en-IN"),
          vendor: b.vendorId?.name || "—",
          gstin: b.vendorId?.gstin || "—",
          state: b.vendorId?.state || "—",
          taxable: +b.subTotal.toFixed(2),
          cgst: +b.cgstAmount.toFixed(2),
          sgst: +b.sgstAmount.toFixed(2),
          igst: +b.igstAmount.toFixed(2),
          itc: +(b.cgstAmount + b.sgstAmount + b.igstAmount).toFixed(2),
          total: +b.totalAmount.toFixed(2),
          payment: b.paymentStatus,
        })),
        `purchase-register-${Date.now()}.xlsx`,
      );
    }

    res.json({
      count: bills.length,
      rows: bills.map((b) => ({
        _id: b._id,
        billNumber: b.billNumber || "—",
        billDate: b.billDate,
        vendor: b.vendorId?.name || "—",
        gstin: b.vendorId?.gstin || "",
        state: b.vendorId?.state || "",
        subTotal: b.subTotal,
        cgstAmount: b.cgstAmount,
        sgstAmount: b.sgstAmount,
        igstAmount: b.igstAmount,
        itc: b.cgstAmount + b.sgstAmount + b.igstAmount,
        totalAmount: b.totalAmount,
        paymentStatus: b.paymentStatus,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/vendor-purchase?from=&to=&export=1
router.get("/vendor-purchase", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const rows = await PurchaseBill.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          billDate: { $gte: fromDate, $lte: toDate },
        },
      },
      {
        $group: {
          _id: "$vendorId",
          billCount: { $sum: 1 },
          taxable: { $sum: "$subTotal" },
          cgst: { $sum: "$cgstAmount" },
          sgst: { $sum: "$sgstAmount" },
          igst: { $sum: "$igstAmount" },
          total: { $sum: "$totalAmount" },
        },
      },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: "vendors",
          localField: "_id",
          foreignField: "_id",
          as: "vendor",
        },
      },
      { $unwind: { path: "$vendor", preserveNullAndEmptyArrays: true } },
    ]);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Vendor Purchase",
        [
          { header: "Vendor", key: "name", width: 28 },
          { header: "GSTIN", key: "gstin", width: 20 },
          { header: "State", key: "state", width: 16 },
          { header: "Bills", key: "count", width: 10 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "ITC (₹)", key: "itc", width: 14 },
          { header: "Total (₹)", key: "total", width: 14 },
        ],
        rows.map((r) => ({
          name: r.vendor?.name || "—",
          gstin: r.vendor?.gstin || "—",
          state: r.vendor?.state || "—",
          count: r.billCount,
          taxable: +r.taxable.toFixed(2),
          itc: +(r.cgst + r.sgst + r.igst).toFixed(2),
          total: +r.total.toFixed(2),
        })),
        `vendor-purchase-${Date.now()}.xlsx`,
      );
    }

    res.json(
      rows.map((r) => ({
        vendorId: r._id,
        name: r.vendor?.name || "—",
        gstin: r.vendor?.gstin || "",
        state: r.vendor?.state || "",
        billCount: r.billCount,
        taxable: +r.taxable.toFixed(2),
        cgst: +r.cgst.toFixed(2),
        sgst: +r.sgst.toFixed(2),
        igst: +r.igst.toFixed(2),
        itc: +(r.cgst + r.sgst + r.igst).toFixed(2),
        total: +r.total.toFixed(2),
      })),
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GST Reports ───────────────────────────────────────────────────────────────

// GET /api/reports/hsn-summary?from=&to=&export=1
router.get("/hsn-summary", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const rows = await GSTInvoice.aggregate([
      {
        $match: {
          tenantId: req.tenant._id,
          invoiceDate: { $gte: fromDate, $lte: toDate },
          status: { $ne: "CANCELLED" },
        },
      },
      { $unwind: "$lineItems" },
      {
        $group: {
          _id: { hsn: "$lineItems.hsnSac", gstRate: "$lineItems.gstRate" },
          description: { $first: "$lineItems.description" },
          totalQty: { $sum: "$lineItems.quantity" },
          taxable: { $sum: "$lineItems.taxableAmount" },
          cgst: { $sum: "$lineItems.cgst" },
          sgst: { $sum: "$lineItems.sgst" },
          igst: { $sum: "$lineItems.igst" },
          total: { $sum: "$lineItems.total" },
        },
      },
      { $sort: { taxable: -1 } },
    ]);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "HSN Summary",
        [
          { header: "HSN/SAC", key: "hsn", width: 14 },
          { header: "Description", key: "desc", width: 30 },
          { header: "GST Rate", key: "rate", width: 12 },
          { header: "Qty", key: "qty", width: 10 },
          { header: "Taxable (₹)", key: "taxable", width: 14 },
          { header: "CGST (₹)", key: "cgst", width: 12 },
          { header: "SGST (₹)", key: "sgst", width: 12 },
          { header: "IGST (₹)", key: "igst", width: 12 },
          { header: "Total GST (₹)", key: "gst", width: 14 },
          { header: "Total (₹)", key: "total", width: 14 },
        ],
        rows.map((r) => ({
          hsn: r._id.hsn || "—",
          desc: r.description || "—",
          rate: `${r._id.gstRate}%`,
          qty: +r.totalQty.toFixed(2),
          taxable: +r.taxable.toFixed(2),
          cgst: +r.cgst.toFixed(2),
          sgst: +r.sgst.toFixed(2),
          igst: +r.igst.toFixed(2),
          gst: +(r.cgst + r.sgst + r.igst).toFixed(2),
          total: +r.total.toFixed(2),
        })),
        `hsn-summary-${Date.now()}.xlsx`,
      );
    }

    res.json(
      rows.map((r) => ({
        hsn: r._id.hsn || "—",
        gstRate: r._id.gstRate,
        description: r.description || "—",
        totalQty: +r.totalQty.toFixed(2),
        taxable: +r.taxable.toFixed(2),
        cgst: +r.cgst.toFixed(2),
        sgst: +r.sgst.toFixed(2),
        igst: +r.igst.toFixed(2),
        gst: +(r.cgst + r.sgst + r.igst).toFixed(2),
        total: +r.total.toFixed(2),
      })),
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/gst-rate-wise?from=&to=&export=1
router.get("/gst-rate-wise", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const [salesRows, purchaseRows] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            invoiceDate: { $gte: fromDate, $lte: toDate },
            status: { $ne: "CANCELLED" },
          },
        },
        { $unwind: "$lineItems" },
        {
          $group: {
            _id: "$lineItems.gstRate",
            taxable: { $sum: "$lineItems.taxableAmount" },
            cgst: { $sum: "$lineItems.cgst" },
            sgst: { $sum: "$lineItems.sgst" },
            igst: { $sum: "$lineItems.igst" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      PurchaseBill.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            billDate: { $gte: fromDate, $lte: toDate },
          },
        },
        { $unwind: "$lineItems" },
        {
          $group: {
            _id: "$lineItems.gstRate",
            taxable: { $sum: "$lineItems.taxableAmount" },
            cgst: { $sum: "$lineItems.cgst" },
            sgst: { $sum: "$lineItems.sgst" },
            igst: { $sum: "$lineItems.igst" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const rateMap = {};
    salesRows.forEach((r) => {
      rateMap[r._id] = { gstRate: r._id, sales: r, purchase: null };
    });
    purchaseRows.forEach((r) => {
      if (!rateMap[r._id])
        rateMap[r._id] = { gstRate: r._id, sales: null, purchase: r };
      else rateMap[r._id].purchase = r;
    });

    const result = Object.values(rateMap)
      .sort((a, b) => a.gstRate - b.gstRate)
      .map((row) => {
        const s = row.sales || {};
        const p = row.purchase || {};
        const outputTax = (s.cgst || 0) + (s.sgst || 0) + (s.igst || 0);
        const inputTax = (p.cgst || 0) + (p.sgst || 0) + (p.igst || 0);
        return {
          gstRate: row.gstRate,
          salesTaxable: +(s.taxable || 0).toFixed(2),
          outputCGST: +(s.cgst || 0).toFixed(2),
          outputSGST: +(s.sgst || 0).toFixed(2),
          outputIGST: +(s.igst || 0).toFixed(2),
          outputTax: +outputTax.toFixed(2),
          purchaseTaxable: +(p.taxable || 0).toFixed(2),
          inputCGST: +(p.cgst || 0).toFixed(2),
          inputSGST: +(p.sgst || 0).toFixed(2),
          inputIGST: +(p.igst || 0).toFixed(2),
          inputTax: +inputTax.toFixed(2),
          netTax: +(outputTax - inputTax).toFixed(2),
        };
      });

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "GST Rate-wise",
        [
          { header: "GST Rate", key: "rate", width: 12 },
          { header: "Sales Taxable (₹)", key: "stax", width: 18 },
          { header: "Output GST (₹)", key: "outgst", width: 16 },
          { header: "Purchase Taxable (₹)", key: "ptax", width: 20 },
          { header: "Input Tax (ITC) (₹)", key: "ingst", width: 18 },
          { header: "Net GST Payable (₹)", key: "netgst", width: 18 },
        ],
        result.map((r) => ({
          rate: `${r.gstRate}%`,
          stax: r.salesTaxable,
          outgst: r.outputTax,
          ptax: r.purchaseTaxable,
          ingst: r.inputTax,
          netgst: r.netTax,
        })),
        `gst-rate-wise-${Date.now()}.xlsx`,
      );
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Inventory Reports ─────────────────────────────────────────────────────────

// GET /api/reports/stock-summary?export=1
router.get("/stock-summary", protect, async (req, res) => {
  try {
    const products = await Product.find({
      tenantId: req.tenant._id,
      isActive: { $ne: false },
    })
      .populate("categoryId", "name")
      .sort({ name: 1 });

    const rows = products.map((p) => ({
      _id: p._id,
      name: p.name,
      sku: p.sku,
      category: p.categoryId?.name || "—",
      unit: p.unit,
      currentStock: p.currentStock,
      minStock: p.minStock || 0,
      purchasePrice: p.purchasePrice || 0,
      sellingPrice: p.sellingPrice || 0,
      stockValue: +(p.currentStock * (p.purchasePrice || 0)).toFixed(2),
      status:
        p.currentStock <= 0
          ? "Out of Stock"
          : p.currentStock <= (p.minStock || 0)
            ? "Low Stock"
            : "In Stock",
    }));

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Stock Summary",
        [
          { header: "Product", key: "name", width: 28 },
          { header: "SKU", key: "sku", width: 14 },
          { header: "Category", key: "category", width: 16 },
          { header: "Unit", key: "unit", width: 8 },
          { header: "Current Stock", key: "stock", width: 14 },
          { header: "Min Stock", key: "min", width: 12 },
          { header: "Purchase Rate (₹)", key: "pRate", width: 18 },
          { header: "Selling Rate (₹)", key: "sRate", width: 16 },
          { header: "Stock Value (₹)", key: "value", width: 16 },
          { header: "Status", key: "status", width: 14 },
        ],
        rows.map((r) => ({
          name: r.name,
          sku: r.sku,
          category: r.category,
          unit: r.unit,
          stock: r.currentStock,
          min: r.minStock,
          pRate: r.purchasePrice,
          sRate: r.sellingPrice,
          value: r.stockValue,
          status: r.status,
        })),
        `stock-summary-${Date.now()}.xlsx`,
      );
    }

    const totalValue = rows.reduce((s, r) => s + r.stockValue, 0);
    res.json({
      rows,
      totalValue: +totalValue.toFixed(2),
      totalProducts: rows.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Finance Reports ───────────────────────────────────────────────────────────

// GET /api/reports/pnl?from=&to=
router.get("/pnl", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const tid = req.tenant._id;

    const [sales, purchases] = await Promise.all([
      GSTInvoice.aggregate([
        {
          $match: {
            tenantId: tid,
            invoiceDate: { $gte: fromDate, $lte: toDate },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" },
            taxable: { $sum: "$subTotal" },
            gst: {
              $sum: { $add: ["$cgstAmount", "$sgstAmount", "$igstAmount"] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      PurchaseBill.aggregate([
        {
          $match: { tenantId: tid, billDate: { $gte: fromDate, $lte: toDate } },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
            taxable: { $sum: "$subTotal" },
            itc: {
              $sum: { $add: ["$cgstAmount", "$sgstAmount", "$igstAmount"] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const s = sales[0] || {};
    const p = purchases[0] || {};
    const grossProfit = (s.taxable || 0) - (p.taxable || 0);
    const netGST = (s.gst || 0) - (p.itc || 0);

    res.json({
      salesRevenue: +(s.revenue || 0).toFixed(2),
      salesTaxable: +(s.taxable || 0).toFixed(2),
      salesGST: +(s.gst || 0).toFixed(2),
      invoiceCount: s.count || 0,
      purchaseTotal: +(p.total || 0).toFixed(2),
      purchaseTaxable: +(p.taxable || 0).toFixed(2),
      itcAvailable: +(p.itc || 0).toFixed(2),
      billCount: p.count || 0,
      grossProfit: +grossProfit.toFixed(2),
      grossMarginPct:
        s.taxable > 0 ? +((grossProfit / s.taxable) * 100).toFixed(1) : 0,
      netGSTPayable: +netGST.toFixed(2),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/payment-collection?from=&to=&export=1
router.get("/payment-collection", protect, async (req, res) => {
  try {
    const { fromDate, toDate } = dateRange(req.query.from, req.query.to);
    const invoices = await GSTInvoice.find({
      tenantId: req.tenant._id,
      invoiceDate: { $gte: fromDate, $lte: toDate },
      status: { $ne: "CANCELLED" },
    })
      .populate("customerId", "name mobile")
      .sort({ invoiceDate: -1 });

    const rows = invoices.map((inv) => ({
      _id: inv._id,
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.invoiceDate,
      dueDate: inv.dueDate,
      customer: inv.customerId?.name || "Walk-in",
      mobile: inv.customerId?.mobile || "",
      totalAmount: inv.totalAmount,
      paidAmount: inv.paidAmount || 0,
      balance: +(inv.totalAmount - (inv.paidAmount || 0)).toFixed(2),
      paymentStatus: inv.paymentStatus,
      overdueDays: inv.dueDate
        ? Math.max(
            0,
            Math.floor((new Date() - new Date(inv.dueDate)) / 86400000),
          )
        : 0,
    }));

    const totalInvoiced = rows.reduce((s, r) => s + r.totalAmount, 0);
    const totalCollected = rows.reduce((s, r) => s + r.paidAmount, 0);
    const totalPending = rows.reduce((s, r) => s + r.balance, 0);

    if (req.query.export === "1") {
      return writeExcel(
        res,
        "Payment Collection",
        [
          { header: "Invoice #", key: "num", width: 18 },
          { header: "Date", key: "date", width: 12 },
          { header: "Due Date", key: "due", width: 12 },
          { header: "Customer", key: "customer", width: 28 },
          { header: "Mobile", key: "mobile", width: 14 },
          { header: "Invoice Amt (₹)", key: "total", width: 16 },
          { header: "Paid (₹)", key: "paid", width: 14 },
          { header: "Balance (₹)", key: "balance", width: 14 },
          { header: "Status", key: "status", width: 12 },
          { header: "Overdue Days", key: "overdue", width: 14 },
        ],
        rows.map((r) => ({
          num: r.invoiceNumber,
          date: new Date(r.invoiceDate).toLocaleDateString("en-IN"),
          due: r.dueDate
            ? new Date(r.dueDate).toLocaleDateString("en-IN")
            : "—",
          customer: r.customer,
          mobile: r.mobile,
          total: r.totalAmount,
          paid: r.paidAmount,
          balance: r.balance,
          status: r.paymentStatus,
          overdue: r.overdueDays,
        })),
        `payment-collection-${Date.now()}.xlsx`,
      );
    }

    res.json({
      rows,
      summary: {
        totalInvoiced: +totalInvoiced.toFixed(2),
        totalCollected: +totalCollected.toFixed(2),
        totalPending: +totalPending.toFixed(2),
        count: rows.length,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
