/**
 * Tax & Billing Engine for Indian Businesses (GST + Non-GST + Composition + Exempt + RCM + Exports/SEZ)
 */

const INDIAN_STATES = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "25": "Daman and Diu",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory",
};

const STATE_NAME_TO_CODE = Object.entries(INDIAN_STATES).reduce(
  (acc, [code, name]) => {
    acc[name.toLowerCase()] = code;
    return acc;
  },
  {
    "j&k": "01",
    "jk": "01",
    "hp": "02",
    "pb": "03",
    "ch": "04",
    "uk": "05",
    "uttaranchal": "05",
    "hr": "06",
    "dl": "07",
    "new delhi": "07",
    "rj": "08",
    "up": "09",
    "br": "10",
    "sk": "11",
    "ar": "12",
    "nl": "13",
    "mn": "14",
    "mz": "15",
    "tr": "16",
    "ml": "17",
    "as": "18",
    "wb": "19",
    "jh": "20",
    "od": "21",
    "orissa": "21",
    "cg": "22",
    "mp": "23",
    "gj": "24",
    "mh": "27",
    "ka": "29",
    "ga": "30",
    "kl": "32",
    "tn": "33",
    "py": "34",
    "pondicherry": "34",
    "ts": "36",
    "ap": "37",
    "la": "38",
  },
);

const GSTIN_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Validate Indian GSTIN format + weighted mod-36 checksum.
 */
function validateGSTIN(gstin) {
  if (!gstin || typeof gstin !== "string") {
    return { valid: false, error: "GSTIN is empty" };
  }
  const clean = gstin.trim().toUpperCase();
  if (clean.length !== 15 || !GSTIN_REGEX.test(clean)) {
    return { valid: false, error: "Invalid GSTIN format (must be 15 alphanumeric characters)" };
  }

  const stateCode = clean.slice(0, 2);
  if (!INDIAN_STATES[stateCode]) {
    return { valid: false, error: `Invalid state code "${stateCode}" in GSTIN` };
  }

  // Mod-36 checksum calculation
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = GSTIN_CHARSET.indexOf(clean[i]);
    if (codePoint === -1) return { valid: false, error: "Invalid character in GSTIN" };
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    const quotient = Math.floor(product / 36);
    const remainder = product % 36;
    sum += quotient + remainder;
  }
  const checkCodePoint = (36 - (sum % 36)) % 36;
  const expectedChar = GSTIN_CHARSET[checkCodePoint];
  if (clean[14] !== expectedChar) {
    return {
      valid: false,
      error: `GSTIN checksum mismatch (expected "${expectedChar}", got "${clean[14]}")`,
    };
  }

  return {
    valid: true,
    gstin: clean,
    stateCode,
    stateName: INDIAN_STATES[stateCode],
    pan: clean.slice(2, 12),
  };
}

/**
 * Normalize state string or code ("27-Maharashtra", "Maharashtra", "27", "MH") to 2-digit code & name.
 */
function resolveState(stateInput) {
  if (!stateInput || typeof stateInput !== "string") {
    return { code: null, name: "" };
  }
  const trimmed = stateInput.trim();
  const codeMatch = trimmed.match(/^(\d{2})(?:\s*[-–]\s*(.+))?$/);
  if (codeMatch && INDIAN_STATES[codeMatch[1]]) {
    return { code: codeMatch[1], name: INDIAN_STATES[codeMatch[1]] };
  }
  const lower = trimmed.toLowerCase();
  if (STATE_NAME_TO_CODE[lower]) {
    const code = STATE_NAME_TO_CODE[lower];
    return { code, name: INDIAN_STATES[code] };
  }
  return { code: null, name: trimmed };
}

/**
 * Determine effective tax mode from tenant & invoice overrides.
 */
function resolveTaxMode(tenant, requestedMode, documentType) {
  if (documentType === "CASH_MEMO" && (!tenant?.gstType || tenant.gstType === "NON_GST" || tenant.gstType === "UNREGISTERED")) {
    return "NON_GST";
  }
  if (requestedMode) return requestedMode;
  const gstType = tenant?.gstType || "REGULAR";
  if (gstType === "UNREGISTERED" || gstType === "NON_GST") return "NON_GST";
  if (gstType === "COMPOSITION") return "COMPOSITION";
  if (gstType === "EXEMPT") return "EXEMPT";
  if (gstType === "SEZ" || gstType === "EXPORT") return "EXPORT_SEZ";
  return "REGULAR";
}

/**
 * Resolve default document type for a tax mode.
 */
function resolveDocumentType(taxMode, requestedType) {
  if (requestedType) return requestedType;
  if (taxMode === "NON_GST") return "CASH_MEMO";
  if (taxMode === "COMPOSITION" || taxMode === "EXEMPT") return "BILL_OF_SUPPLY";
  return "TAX_INVOICE";
}

function applyRoundOff(rawAmount, roundOffMode = "AUTO") {
  const raw = +rawAmount.toFixed(2);
  let target = raw;
  if (roundOffMode === "AUTO") target = Math.round(raw);
  else if (roundOffMode === "UP") target = Math.ceil(raw);
  else if (roundOffMode === "DOWN") target = Math.floor(raw);
  const roundOff = +(target - raw).toFixed(2);
  return { roundOff, totalAmount: +(raw + roundOff).toFixed(2) };
}

/**
 * Calculate line items and document totals across ALL Indian tax modes.
 */
function calculateDocumentTotals({
  taxMode = "REGULAR",
  documentType = "TAX_INVOICE",
  tenantState = "",
  tenantGstin = "",
  placeOfSupply = "",
  customerState = "",
  customerGstin = "",
  lineItems = [],
  discountAmount = 0,
  roundOffMode = "AUTO",
  reverseCharge = false,
  withPaymentOfTax = false,
  tdsRate = 0,
}) {
  const isTaxZeroMode =
    taxMode === "NON_GST" ||
    taxMode === "COMPOSITION" ||
    taxMode === "EXEMPT" ||
    (taxMode === "EXPORT_SEZ" && !withPaymentOfTax);

  const originState = resolveState(
    tenantState || (tenantGstin ? tenantGstin.slice(0, 2) : ""),
  );
  const destState = resolveState(
    placeOfSupply || customerState || (customerGstin ? customerGstin.slice(0, 2) : ""),
  );

  let isInterState = false;
  if (taxMode === "EXPORT_SEZ") {
    isInterState = true;
  } else if (originState.code && destState.code) {
    isInterState = originState.code !== destState.code;
  } else if (originState.name && destState.name) {
    isInterState = originState.name.toLowerCase() !== destState.name.toLowerCase();
  }

  const processedItems = lineItems.map((item, idx) => {
    const qty = Number(item.quantity) || 0;
    const baseRate = Number(item.rate) || 0;
    const modifiers = Array.isArray(item.modifiers) ? item.modifiers : [];
    const modifierSum = modifiers.reduce((s, m) => s + (Number(m.price) || 0), 0);
    const effectiveRate = +(baseRate + modifierSum).toFixed(2);
    const discountPct = Number(item.discount) || 0;
    const taxableAmount = +(qty * effectiveRate * (1 - discountPct / 100)).toFixed(2);

    const effectiveGstRate = isTaxZeroMode ? 0 : Number(item.gstRate) || 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    const cess = isTaxZeroMode ? 0 : +(Number(item.cess) || 0);

    if (effectiveGstRate > 0) {
      if (isInterState) {
        igst = +(taxableAmount * (effectiveGstRate / 100)).toFixed(2);
      } else {
        cgst = +(taxableAmount * (effectiveGstRate / 200)).toFixed(2);
        sgst = +(taxableAmount * (effectiveGstRate / 200)).toFixed(2);
      }
    }

    // In RCM, supplier invoice still shows tax components for recipient liability tracking,
    // or recipient self-invoices. Standard Indian practice: total payable to supplier excludes RCM tax if reverseCharge is on TAX_INVOICE?
    // Actually on RCM Tax Invoice, tax is shown as payable by recipient (not added to supplier's payable total, OR tracked separately).
    // Here we keep line total = taxableAmount + tax when not RCM-excluded, and expose rcmTaxPayableByRecipient.
    const itemTax = cgst + sgst + igst + cess;
    const total = +(taxableAmount + (reverseCharge || taxMode === "RCM" ? 0 : itemTax)).toFixed(2);

    return {
      ...item,
      quantity: qty,
      rate: baseRate,
      modifiers,
      taxableAmount,
      gstRate: effectiveGstRate,
      cgst,
      sgst,
      igst,
      cess,
      total,
      sortOrder: idx,
    };
  });

  const subTotal = +processedItems.reduce((s, i) => s + i.taxableAmount, 0).toFixed(2);
  const cgstAmount = +processedItems.reduce((s, i) => s + i.cgst, 0).toFixed(2);
  const sgstAmount = +processedItems.reduce((s, i) => s + i.sgst, 0).toFixed(2);
  const igstAmount = +processedItems.reduce((s, i) => s + i.igst, 0).toFixed(2);
  const cessAmount = +processedItems.reduce((s, i) => s + i.cess, 0).toFixed(2);
  const disc = +(Number(discountAmount) || 0).toFixed(2);
  const totalTax = +(cgstAmount + sgstAmount + igstAmount + cessAmount).toFixed(2);

  const isRcm = Boolean(reverseCharge || taxMode === "RCM");
  const rawTotal = Math.max(0, subTotal - disc + (isRcm ? 0 : totalTax));
  const { roundOff, totalAmount } = applyRoundOff(rawTotal, roundOffMode);

  const tds = tdsRate > 0 ? +(subTotal * (tdsRate / 100)).toFixed(2) : 0;
  const netPayable = +Math.max(0, totalAmount - tds).toFixed(2);

  return {
    taxMode,
    documentType,
    isInterState,
    originState: originState.name || tenantState,
    resolvedPlaceOfSupply: destState.name || placeOfSupply || (taxMode === "NON_GST" ? "Counter" : ""),
    reverseCharge: isRcm,
    rcmTaxAmount: isRcm ? totalTax : 0,
    lineItems: processedItems,
    subTotal,
    cgstAmount,
    sgstAmount,
    igstAmount,
    cessAmount,
    discountAmount: disc,
    roundOff,
    totalAmount,
    tdsRate: Number(tdsRate) || 0,
    tdsAmount: tds,
    netPayable,
  };
}

/**
 * Get FY short tag like "26-27" from date.
 */
function getFYShort(date = new Date()) {
  const d = new Date(date);
  const m = d.getMonth() + 1;
  const y = d.getFullYear();
  const start = m >= 4 ? y : y - 1;
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
}

const DOC_PREFIX_MAP = {
  TAX_INVOICE: "INV",
  BILL_OF_SUPPLY: "BOS",
  CASH_MEMO: "CM",
  RECEIPT_VOUCHER: "RV",
  PROFORMA: "PI",
  QUOTATION: "QT",
  CREDIT_NOTE: "CN",
  DEBIT_NOTE: "DN",
  DELIVERY_CHALLAN: "DC",
};

/**
 * Format FY-scoped consecutive invoice number guaranteed <= 16 characters (GST Rule 46(b)).
 */
function formatDocumentNumber({ prefix, fyShort, counter, simpleCounter = false }) {
  if (simpleCounter) {
    return `${prefix}-${String(counter).padStart(4, "0")}`.slice(0, 16);
  }
  const cleanPrefix = (prefix || "INV").replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 4);
  const numStr = String(counter).padStart(5, "0");
  // e.g. INV/26-27/00001 -> 3 + 1 + 5 + 1 + 5 = 15 chars (<= 16)
  const candidate = `${cleanPrefix}/${fyShort}/${numStr}`;
  return candidate.slice(0, 16);
}

/**
 * Generate standard NPCI UPI Deep Link / QR payload.
 */
function generateUpiQrPayload({ upiId, payeeName, amount, txnRef, note }) {
  if (!upiId) return "";
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: (payeeName || "Merchant").slice(0, 50),
    cu: "INR",
  });
  if (amount && Number(amount) > 0) params.set("am", Number(amount).toFixed(2));
  if (txnRef) params.set("tr", txnRef.slice(0, 35));
  if (note) params.set("tn", note.slice(0, 50));
  return `upi://pay?${params.toString()}`;
}

module.exports = {
  INDIAN_STATES,
  validateGSTIN,
  resolveState,
  resolveTaxMode,
  resolveDocumentType,
  applyRoundOff,
  calculateDocumentTotals,
  getFYShort,
  DOC_PREFIX_MAP,
  formatDocumentNumber,
  generateUpiQrPayload,
};
