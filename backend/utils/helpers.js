const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");

exports.signAccessToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });

exports.signRefreshToken = () => uuid();

exports.getCurrentFY = () => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  return month >= 4 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};

const {
  getFYShort,
  DOC_PREFIX_MAP,
  formatDocumentNumber,
} = require("./taxEngine");

exports.generateInvoiceNumber = async (tenant, docType = "TAX_INVOICE", options = {}) => {
  const Tenant = require("../models/Tenant");
  const fyShort = getFYShort(options.date || new Date());
  const defaultPrefix = DOC_PREFIX_MAP[docType] || docType.slice(0, 3) || "INV";
  const prefix =
    docType === "TAX_INVOICE" && tenant.settings?.invoicePrefix
      ? tenant.settings.invoicePrefix
      : options.prefix || defaultPrefix;

  const seriesKey = `${prefix}_${fyShort}`.replace(/\./g, "_");
  const counterField = `settings.seriesCounters.${seriesKey}`;

  const updated = await Tenant.findByIdAndUpdate(
    tenant._id,
    {
      $inc: {
        "settings.invoiceCounter": 1,
        [counterField]: 1,
      },
    },
    { new: true },
  );

  const rawCounter =
    updated?.settings?.seriesCounters?.get?.(seriesKey) ??
    updated?.settings?.seriesCounters?.[seriesKey] ??
    updated?.settings?.invoiceCounter ??
    1;

  return formatDocumentNumber({
    prefix,
    fyShort,
    counter: rawCounter,
    simpleCounter: Boolean(options.simpleCounter),
  });
};

exports.calcGST = (taxableAmount, gstRate, isInterState = false) => {
  if (isInterState) {
    return {
      igst: +(taxableAmount * (gstRate / 100)).toFixed(2),
      cgst: 0,
      sgst: 0,
    };
  }
  const half = +(taxableAmount * (gstRate / 200)).toFixed(2);
  return { igst: 0, cgst: half, sgst: half };
};

exports.parsePeriod = (period, financialYear) => {
  const months = {
    Apr: 4,
    May: 5,
    Jun: 6,
    Jul: 7,
    Aug: 8,
    Sep: 9,
    Oct: 10,
    Nov: 11,
    Dec: 12,
    Jan: 1,
    Feb: 2,
    Mar: 3,
  };
  const [fyStart, fyEnd] = financialYear.split("-").map(Number);
  const month = months[period] || 1;
  const year = month >= 4 ? fyStart : fyEnd;
  return {
    month,
    year,
    from: new Date(year, month - 1, 1),
    to: new Date(year, month, 0, 23, 59, 59),
  };
};

exports.DEFAULT_COA = [
  {
    code: "1000",
    name: "Cash in Hand",
    type: "ASSET",
    subType: "Current Asset",
  },
  {
    code: "1010",
    name: "Bank Account",
    type: "ASSET",
    subType: "Current Asset",
  },
  {
    code: "1100",
    name: "Accounts Receivable",
    type: "ASSET",
    subType: "Current Asset",
  },
  { code: "1110", name: "Input CGST", type: "ASSET", subType: "Current Asset" },
  { code: "1111", name: "Input SGST", type: "ASSET", subType: "Current Asset" },
  { code: "1112", name: "Input IGST", type: "ASSET", subType: "Current Asset" },
  { code: "1200", name: "Inventory", type: "ASSET", subType: "Current Asset" },
  { code: "1500", name: "Fixed Assets", type: "ASSET", subType: "Fixed Asset" },
  {
    code: "2000",
    name: "Accounts Payable",
    type: "LIABILITY",
    subType: "Current Liability",
  },
  {
    code: "2100",
    name: "Output CGST Payable",
    type: "LIABILITY",
    subType: "Current Liability",
  },
  {
    code: "2101",
    name: "Output SGST Payable",
    type: "LIABILITY",
    subType: "Current Liability",
  },
  {
    code: "2102",
    name: "Output IGST Payable",
    type: "LIABILITY",
    subType: "Current Liability",
  },
  {
    code: "2200",
    name: "TDS Payable",
    type: "LIABILITY",
    subType: "Current Liability",
  },
  {
    code: "3000",
    name: "Owner Capital",
    type: "EQUITY",
    subType: "Owner Equity",
  },
  {
    code: "3100",
    name: "Retained Earnings",
    type: "EQUITY",
    subType: "Retained Earnings",
  },
  { code: "4000", name: "Sales Revenue", type: "INCOME", subType: "Revenue" },
  {
    code: "4100",
    name: "Other Income",
    type: "INCOME",
    subType: "Other Income",
  },
  {
    code: "5000",
    name: "Cost of Goods Sold",
    type: "EXPENSE",
    subType: "Direct Expense",
  },
  {
    code: "5100",
    name: "Salaries & Wages",
    type: "EXPENSE",
    subType: "Operating Expense",
  },
  { code: "5200", name: "Rent", type: "EXPENSE", subType: "Operating Expense" },
  {
    code: "5300",
    name: "Utilities",
    type: "EXPENSE",
    subType: "Operating Expense",
  },
  {
    code: "5400",
    name: "Marketing & Advertising",
    type: "EXPENSE",
    subType: "Operating Expense",
  },
  {
    code: "5500",
    name: "Bank Charges",
    type: "EXPENSE",
    subType: "Finance Expense",
  },
  {
    code: "5600",
    name: "Depreciation",
    type: "EXPENSE",
    subType: "Operating Expense",
  },
];

exports.DEFAULT_TAX_RATES = [
  { name: "GST 0%", rate: 0, cgst: 0, sgst: 0, igst: 0 },
  { name: "GST 5%", rate: 5, cgst: 2.5, sgst: 2.5, igst: 5 },
  { name: "GST 12%", rate: 12, cgst: 6, sgst: 6, igst: 12 },
  { name: "GST 18%", rate: 18, cgst: 9, sgst: 9, igst: 18 },
  { name: "GST 28%", rate: 28, cgst: 14, sgst: 14, igst: 28 },
];
