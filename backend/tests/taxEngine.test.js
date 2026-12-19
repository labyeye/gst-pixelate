const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateGSTIN,
  resolveState,
  resolveTaxMode,
  resolveDocumentType,
  applyRoundOff,
  calculateDocumentTotals,
  getFYShort,
  formatDocumentNumber,
  generateUpiQrPayload,
} = require("../utils/taxEngine");

test("GSTIN validation: accepts valid GSTIN and rejects bad checksum/format", () => {
  const valid = validateGSTIN("27AAPFU0939F1ZV");
  assert.equal(valid.valid, true);
  assert.equal(valid.stateCode, "27");
  assert.equal(valid.stateName, "Maharashtra");
  assert.equal(valid.pan, "AAPFU0939F");

  const badChecksum = validateGSTIN("27AAPFU0939F1Z0");
  assert.equal(badChecksum.valid, false);
  assert.match(badChecksum.error, /checksum/i);

  const badFormat = validateGSTIN("INVALID123");
  assert.equal(badFormat.valid, false);
});

test("Non-GST / Chai ki tapri cash memo: zero tax, supports addons/modifiers", () => {
  const result = calculateDocumentTotals({
    taxMode: "NON_GST",
    documentType: "CASH_MEMO",
    lineItems: [
      {
        description: "Masala Chai",
        quantity: 2,
        rate: 15,
        gstRate: 5, // should be forced to 0 in NON_GST
        modifiers: [
          { name: "Extra Ginger", price: 5 },
          { name: "Kulhad", price: 5 },
        ],
      },
      { description: "Bun Maska", quantity: 1, rate: 30, gstRate: 5 },
    ],
    roundOffMode: "AUTO",
  });

  // (15 + 5 + 5) * 2 = 50; + 30 = 80
  assert.equal(result.subTotal, 80);
  assert.equal(result.cgstAmount, 0);
  assert.equal(result.sgstAmount, 0);
  assert.equal(result.igstAmount, 0);
  assert.equal(result.totalAmount, 80);
  assert.equal(result.lineItems[0].gstRate, 0);
});

test("Composition Scheme Bill of Supply: zero tax charged to customer", () => {
  const taxMode = resolveTaxMode({ gstType: "COMPOSITION" });
  const docType = resolveDocumentType(taxMode);
  assert.equal(taxMode, "COMPOSITION");
  assert.equal(docType, "BILL_OF_SUPPLY");

  const result = calculateDocumentTotals({
    taxMode,
    documentType: docType,
    tenantState: "Karnataka",
    placeOfSupply: "Karnataka",
    lineItems: [{ description: "Kirana Basket", quantity: 1, rate: 500, gstRate: 18 }],
  });

  assert.equal(result.subTotal, 500);
  assert.equal(result.cgstAmount, 0);
  assert.equal(result.sgstAmount, 0);
  assert.equal(result.totalAmount, 500);
});

test("Regular GST Intra-state: splits CGST + SGST evenly even with state code formats", () => {
  const result = calculateDocumentTotals({
    taxMode: "REGULAR",
    documentType: "TAX_INVOICE",
    tenantState: "27-Maharashtra",
    placeOfSupply: "MH",
    lineItems: [{ description: "Design Retainer", quantity: 1, rate: 1000, gstRate: 18 }],
  });

  assert.equal(result.isInterState, false);
  assert.equal(result.cgstAmount, 90);
  assert.equal(result.sgstAmount, 90);
  assert.equal(result.igstAmount, 0);
  assert.equal(result.totalAmount, 1180);
});

test("Regular GST Inter-state: charges IGST", () => {
  const result = calculateDocumentTotals({
    taxMode: "REGULAR",
    documentType: "TAX_INVOICE",
    tenantState: "Maharashtra",
    placeOfSupply: "29-Karnataka",
    lineItems: [{ description: "Software License", quantity: 2, rate: 1000, gstRate: 18 }],
  });

  assert.equal(result.isInterState, true);
  assert.equal(result.cgstAmount, 0);
  assert.equal(result.sgstAmount, 0);
  assert.equal(result.igstAmount, 360);
  assert.equal(result.totalAmount, 2360);
});

test("Reverse Charge (RCM) & Export/SEZ LUT vs With Payment", () => {
  const rcm = calculateDocumentTotals({
    taxMode: "RCM",
    tenantState: "Delhi",
    placeOfSupply: "Delhi",
    lineItems: [{ description: "GTA Freight", quantity: 1, rate: 1000, gstRate: 5 }],
  });
  assert.equal(rcm.reverseCharge, true);
  assert.equal(rcm.rcmTaxAmount, 50);
  assert.equal(rcm.totalAmount, 1000); // Supplier payable excludes RCM tax

  const exportLut = calculateDocumentTotals({
    taxMode: "EXPORT_SEZ",
    withPaymentOfTax: false,
    lineItems: [{ description: "SaaS Export", quantity: 1, rate: 5000, gstRate: 18 }],
  });
  assert.equal(exportLut.igstAmount, 0);
  assert.equal(exportLut.totalAmount, 5000);

  const exportTaxed = calculateDocumentTotals({
    taxMode: "EXPORT_SEZ",
    withPaymentOfTax: true,
    lineItems: [{ description: "SaaS Export", quantity: 1, rate: 5000, gstRate: 18 }],
  });
  assert.equal(exportTaxed.igstAmount, 900);
  assert.equal(exportTaxed.totalAmount, 5900);
});

test("Credit Note & TDS deduction for Services", () => {
  const cn = calculateDocumentTotals({
    taxMode: "REGULAR",
    documentType: "CREDIT_NOTE",
    tenantState: "Maharashtra",
    placeOfSupply: "Maharashtra",
    lineItems: [{ description: "Returned Goods", quantity: 1, rate: 200, gstRate: 12 }],
    tdsRate: 10,
  });
  assert.equal(cn.cgstAmount, 12);
  assert.equal(cn.sgstAmount, 12);
  assert.equal(cn.totalAmount, 224);
  assert.equal(cn.tdsAmount, 20);
  assert.equal(cn.netPayable, 204);
});

test("Round-off modes: AUTO, UP, DOWN, NONE", () => {
  assert.deepEqual(applyRoundOff(100.49, "AUTO"), { roundOff: -0.49, totalAmount: 100 });
  assert.deepEqual(applyRoundOff(100.51, "AUTO"), { roundOff: 0.49, totalAmount: 101 });
  assert.deepEqual(applyRoundOff(100.1, "UP"), { roundOff: 0.9, totalAmount: 101 });
  assert.deepEqual(applyRoundOff(100.9, "DOWN"), { roundOff: -0.9, totalAmount: 100 });
  assert.deepEqual(applyRoundOff(100.37, "NONE"), { roundOff: 0, totalAmount: 100.37 });
});

test("FY-scoped invoice numbering is <= 16 chars & UPI QR payload is valid", () => {
  const fyShort = getFYShort(new Date("2026-06-15"));
  assert.equal(fyShort, "26-27");

  const invNo = formatDocumentNumber({ prefix: "INV", fyShort, counter: 42 });
  assert.equal(invNo, "INV/26-27/00042");
  assert.ok(invNo.length <= 16);

  const counterNo = formatDocumentNumber({ prefix: "CM", fyShort, counter: 7, simpleCounter: true });
  assert.equal(counterNo, "CM-0007");
  assert.ok(counterNo.length <= 16);

  const qr = generateUpiQrPayload({
    upiId: "chai@upi",
    payeeName: "Tapri Chai",
    amount: 80,
    txnRef: invNo,
  });
  assert.ok(qr.startsWith("upi://pay?"));
  assert.ok(qr.includes("pa=chai%40upi"));
  assert.ok(qr.includes("am=80.00"));
});

test("resolveState handles codes and abbreviations", () => {
  assert.deepEqual(resolveState("27-Maharashtra"), { code: "27", name: "Maharashtra" });
  assert.deepEqual(resolveState("KA"), { code: "29", name: "Karnataka" });
});
