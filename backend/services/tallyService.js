const axios = require("axios");

/**
 * Build a per-tenant Tally base URL from the tenant's saved config.
 * Each client stores their own host + port in Tenant.tally.
 * Falls back to env vars for local dev / single-tenant setups.
 */
function tallyBase(cfg = {}) {
  const host = cfg.host || process.env.TALLY_HOST || "http://localhost";
  const port = cfg.port || process.env.TALLY_PORT || 9000;
  return `${host}:${port}`;
}

async function sendXML(xml, cfg = {}) {
  const response = await axios.post(tallyBase(cfg), xml, {
    headers: { "Content-Type": "text/xml" },
    timeout: 15000,
  });
  return response.data;
}

function buildExportEnvelope(reportName, extras = "") {
  return `<ENVELOPE>
  <HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>${reportName}</REPORTNAME>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
          ${extras}
        </STATICVARIABLES>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>`;
}

function buildVoucherXML(invoice, tenantName) {
  const date = new Date(invoice.invoiceDate)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");
  const partyName = invoice.customerId?.name || "Cash";
  const partyGstin = invoice.customerId?.gstin || "";

  // Credit Notes use a different voucher type in Tally
  const isCreditNote = invoice.invoiceType === "CREDIT_NOTE";
  const vchType = isCreditNote ? "Credit Note" : "Sales";

  // Build narration with item details so Tally users can see what was sold
  const itemNarration = invoice.lineItems
    .map(
      (i) =>
        `${i.description} x ${i.qty || i.quantity} @ ${i.rate}` +
        (i.hsnSac ? ` [HSN: ${i.hsnSac}]` : ""),
    )
    .join("; ");
  const narration = `Inv: ${invoice.invoiceNumber}${itemNarration ? " | " + itemNarration : ""}`;

  // All line items collapse into a single Sales ledger (Tally standard practice).
  // Individual item descriptions go in the narration above.
  // For businesses that want per-item ledgers, they map manually in Tally after import.
  const salesLedgerEntries = `
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Sales</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-${invoice.subTotal.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`;

  const gstEntries = [];
  if (invoice.cgstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>CGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-${invoice.cgstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }
  if (invoice.sgstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>SGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-${invoice.sgstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }
  if (invoice.igstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>IGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-${invoice.igstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }

  return `
  <VOUCHER VCHTYPE="${vchType}" ACTION="Create">
    <DATE>${date}</DATE>
    <VOUCHERTYPENAME>${vchType}</VOUCHERTYPENAME>
    <VOUCHERNUMBER>${invoice.invoiceNumber}</VOUCHERNUMBER>
    <ISINVOICE>Yes</ISINVOICE>
    <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
    ${invoice.placeOfSupply ? `<PLACEOFSUPPLY>${invoice.placeOfSupply}</PLACEOFSUPPLY>` : ""}
    ${partyGstin ? `<PARTYGSTIN>${partyGstin}</PARTYGSTIN>` : ""}
    <NARRATION>${narration}</NARRATION>
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>${partyName}</LEDGERNAME>
      <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
      <AMOUNT>${invoice.totalAmount.toFixed(2)}</AMOUNT>
      <BILLALLOCATIONS.LIST>
        <NAME>${invoice.invoiceNumber}</NAME>
        <BILLTYPE>New Ref</BILLTYPE>
        <AMOUNT>${invoice.totalAmount.toFixed(2)}</AMOUNT>
      </BILLALLOCATIONS.LIST>
    </ALLLEDGERENTRIES.LIST>
    ${salesLedgerEntries}
    ${gstEntries.join("")}
  </VOUCHER>`;
}

/** cfg = { host, port, companyName } — from req.tenant.tally */

async function pingTally(cfg = {}) {
  try {
    const xml = buildExportEnvelope("List of Companies");
    const data = await sendXML(xml, cfg);
    return {
      connected: true,
      host: tallyBase(cfg),
      response: data?.slice(0, 200),
    };
  } catch (err) {
    return { connected: false, host: tallyBase(cfg), error: err.message };
  }
}

async function getCompanies(cfg = {}) {
  const xml = buildExportEnvelope("List of Companies");
  return sendXML(xml, cfg);
}

async function getLedgers(cfg = {}) {
  const xml = buildExportEnvelope("List of Accounts");
  return sendXML(xml, cfg);
}

async function getVouchers(fromDate, toDate, cfg = {}) {
  const from = new Date(fromDate).toISOString().slice(0, 10).replace(/-/g, "");
  const to = new Date(toDate).toISOString().slice(0, 10).replace(/-/g, "");
  const xml = buildExportEnvelope(
    "Voucher Register",
    `
    <SVFROMDATE>${from}</SVFROMDATE>
    <SVTODATE>${to}</SVTODATE>
    <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
  `,
  );
  return sendXML(xml, cfg);
}

async function pushInvoicesToTally(invoices, tenantName, cfg = {}) {
  const company = cfg.companyName || tenantName;
  const voucherXMLs = invoices
    .map((inv) => buildVoucherXML(inv, company))
    .join("\n");

  const xml = `<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES><SVCURRENTCOMPANY>${company}</SVCURRENTCOMPANY></STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          ${voucherXMLs}
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  return sendXML(xml, cfg);
}

async function createLedger(
  name,
  group = "Sundry Debtors",
  gstin = "",
  cfg = {},
) {
  const xml = `<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC><REPORTNAME>All Masters</REPORTNAME></REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <LEDGER NAME="${name}" ACTION="Create">
            <NAME>${name}</NAME>
            <PARENT>${group}</PARENT>
            ${gstin ? `<TAXREGISTRATIONNUMBER>${gstin}</TAXREGISTRATIONNUMBER>` : ""}
          </LEDGER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
  return sendXML(xml, cfg);
}

function buildPurchaseVoucherXML(bill, tenantName) {
  const date = new Date(bill.billDate)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");
  const partyName = bill.vendorId?.name || "Cash";
  const partyGstin = bill.vendorId?.gstin || "";

  const itemNarration = (bill.lineItems || [])
    .map(
      (i) =>
        `${i.productName || i.description || "Item"} x ${i.quantity || 1}` +
        (i.hsnCode ? ` [HSN: ${i.hsnCode}]` : ""),
    )
    .join("; ");
  const narration = `Bill: ${bill.billNumber || "—"}${itemNarration ? " | " + itemNarration : ""}`;

  // All items collapse into single "Purchase" ledger (Tally standard).
  const purchaseLedgerEntry = `
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Purchase</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>${bill.subTotal.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`;

  const gstEntries = [];
  if (bill.cgstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Input CGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>${bill.cgstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }
  if (bill.sgstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Input SGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>${bill.sgstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }
  if (bill.igstAmount > 0) {
    gstEntries.push(`
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Input IGST</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>${bill.igstAmount.toFixed(2)}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>`);
  }

  return `
  <VOUCHER VCHTYPE="Purchase" ACTION="Create">
    <DATE>${date}</DATE>
    <VOUCHERTYPENAME>Purchase</VOUCHERTYPENAME>
    <VOUCHERNUMBER>${bill.billNumber || ""}</VOUCHERNUMBER>
    <ISINVOICE>Yes</ISINVOICE>
    <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
    ${partyGstin ? `<PARTYGSTIN>${partyGstin}</PARTYGSTIN>` : ""}
    <NARRATION>${narration}</NARRATION>
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>${partyName}</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-${bill.totalAmount.toFixed(2)}</AMOUNT>
      <BILLALLOCATIONS.LIST>
        <NAME>${bill.billNumber || "Bill"}</NAME>
        <BILLTYPE>New Ref</BILLTYPE>
        <AMOUNT>-${bill.totalAmount.toFixed(2)}</AMOUNT>
      </BILLALLOCATIONS.LIST>
    </ALLLEDGERENTRIES.LIST>
    ${purchaseLedgerEntry}
    ${gstEntries.join("")}
  </VOUCHER>`;
}

async function pushPurchaseBillsToTally(bills, tenantName, cfg = {}) {
  const company = cfg.companyName || tenantName;
  const voucherXMLs = bills
    .map((b) => buildPurchaseVoucherXML(b, company))
    .join("\n");

  const xml = `<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES><SVCURRENTCOMPANY>${company}</SVCURRENTCOMPANY></STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          ${voucherXMLs}
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  return sendXML(xml, cfg);
}

module.exports = {
  pingTally,
  getCompanies,
  getLedgers,
  getVouchers,
  pushInvoicesToTally,
  pushPurchaseBillsToTally,
  createLedger,
};
