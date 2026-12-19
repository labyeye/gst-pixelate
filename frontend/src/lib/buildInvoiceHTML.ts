import nestgstLogoBg from "@/assets/NestGSTLogowithBG.png";

function esc(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function numToWords(n: number): string {
  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  if (n === 0) return "Zero Rupees Only";
  const w = (x: number): string => {
    if (x < 20) return a[x] || "";
    if (x < 100) return b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : "");
    if (x < 1000) return a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + w(x % 100) : "");
    if (x < 100000) return w(Math.floor(x / 1000)) + " Thousand" + (x % 1000 ? " " + w(x % 1000) : "");
    if (x < 10000000) return w(Math.floor(x / 100000)) + " Lakh" + (x % 100000 ? " " + w(x % 100000) : "");
    return w(Math.floor(x / 10000000)) + " Crore" + (x % 10000000 ? " " + w(x % 10000000) : "");
  };
  const paise = Math.round((n % 1) * 100);
  let res = w(Math.floor(n)) + " Rupees";
  if (paise > 0) res += " and " + w(paise) + " Paise";
  return res + " Only";
}

function fmt(n: unknown): string {
  return (
    "Rs. " +
    Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function fmtDate(v: unknown): string {
  if (!v) return "—";
  try {
    return new Date(String(v)).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(v);
  }
}

export function buildInvoiceHTML(inv: Record<string, any>, tenant: Record<string, any> | null): string {
  const t = tenant || {};
  const cust = (inv.customerId && typeof inv.customerId === "object" ? inv.customerId : {}) as Record<string, any>;
  const items = Array.isArray(inv.lineItems) ? inv.lineItems : [];

  const isNonGst = ["NON_GST", "COMPOSITION", "EXEMPT"].includes(inv.taxMode || "");
  const docTitle =
    inv.invoiceType === "BILL_OF_SUPPLY"
      ? "BILL OF SUPPLY"
      : inv.invoiceType === "CASH_MEMO"
        ? "CASH MEMO"
        : inv.invoiceType === "QUOTATION"
          ? "QUOTATION"
          : inv.invoiceType === "PROFORMA"
            ? "PROFORMA INVOICE"
            : inv.invoiceType === "DELIVERY_CHALLAN"
              ? "DELIVERY CHALLAN"
              : inv.invoiceType === "CREDIT_NOTE"
                ? "CREDIT NOTE"
                : inv.invoiceType === "DEBIT_NOTE"
                  ? "DEBIT NOTE"
                  : "TAX INVOICE";

  const isInterState = Number(inv.igstAmount || 0) > 0;
  const subTotal = Number(inv.subTotal || 0);
  const cgst = Number(inv.cgstAmount || 0);
  const sgst = Number(inv.sgstAmount || 0);
  const igst = Number(inv.igstAmount || 0);
  const taxAmt = cgst + sgst + igst;
  const total = Number(inv.totalAmount || 0);
  const paid = Number(inv.paidAmount || 0);
  const balance = Math.max(0, total - paid);

  const invoiceNumber = esc(inv.invoiceNumber || "—");
  const invoiceDate = fmtDate(inv.invoiceDate || inv.createdAt);
  const dueDate = fmtDate(inv.dueDate || inv.invoiceDate || inv.createdAt);

  const sellerAddress = [t.address, t.city, t.state, t.pincode].filter(Boolean).map(esc).join(", ");
  const clientName = esc(cust.name || inv.customerName || "Walk-in Customer");
  const clientAddress = [cust.address, cust.city, cust.state, cust.pincode].filter(Boolean).map(esc).join(", ");

  const itemRows = items
    .map(
      (it: Record<string, any>, idx: number) => `
      <tr>
        <td class="col-sno">${idx + 1}</td>
        <td class="col-desc">${esc(it.description)}</td>
        <td class="col-hsn">${esc(it.hsnSac || "—")}</td>
        <td class="col-qty">${Number(it.quantity || 0)}</td>
        <td class="col-unit">${esc(it.unit || "NOS")}</td>
        <td class="col-rate">${fmt(it.rate)}</td>
        <td class="col-amt">${fmt(it.taxableAmount ?? Number(it.quantity || 0) * Number(it.rate || 0))}</td>
      </tr>`,
    )
    .join("");

  const emptyCount = Math.max(0, 5 - items.length);
  const emptyRows = Array.from({ length: emptyCount })
    .map(() => `<tr class="empty-row"><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`)
    .join("");

  // HSN/SAC summary grouped by hsnSac + gstRate
  const hsnMap = new Map<string, { hsn: string; taxable: number; rate: number; cgst: number; sgst: number; igst: number }>();
  for (const it of items) {
    const hsn = String(it.hsnSac || "—");
    const rate = Number(it.gstRate || 0);
    const key = `${hsn}_${rate}`;
    const prev = hsnMap.get(key) || { hsn, taxable: 0, rate, cgst: 0, sgst: 0, igst: 0 };
    prev.taxable += Number(it.taxableAmount || 0);
    prev.cgst += Number(it.cgst || 0);
    prev.sgst += Number(it.sgst || 0);
    prev.igst += Number(it.igst || 0);
    hsnMap.set(key, prev);
  }
  const hsnList = Array.from(hsnMap.values());

  const taxHeader = isInterState
    ? `<tr><th>HSN/SAC</th><th>Taxable Value</th><th>IGST Rate</th><th>IGST Amt</th><th>Total Tax</th></tr>`
    : `<tr><th>HSN/SAC</th><th>Taxable Value</th><th>CGST Rate</th><th>CGST Amt</th><th>SGST Rate</th><th>SGST Amt</th><th>Total Tax</th></tr>`;

  const taxRows = hsnList
    .map((h) =>
      isInterState
        ? `<tr><td>${esc(h.hsn)}</td><td style="text-align:right">${fmt(h.taxable)}</td><td style="text-align:right">${h.rate}%</td><td style="text-align:right">${fmt(h.igst)}</td><td style="text-align:right">${fmt(h.igst)}</td></tr>`
        : `<tr><td>${esc(h.hsn)}</td><td style="text-align:right">${fmt(h.taxable)}</td><td style="text-align:right">${h.rate / 2}%</td><td style="text-align:right">${fmt(h.cgst)}</td><td style="text-align:right">${h.rate / 2}%</td><td style="text-align:right">${fmt(h.sgst)}</td><td style="text-align:right">${fmt(h.cgst + h.sgst)}</td></tr>`,
    )
    .join("");

  const bank = t.bankDetails || {};

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${docTitle} ${invoiceNumber}</title>
<style>
@page { margin: 0; size: A4; }
* { margin:0; padding:0; box-sizing:border-box; }
html, body { margin: 0; padding: 0; }
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
body { font-family: "DM Sans", Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background:#fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page-wrap { margin: 10mm; }
.outer { border: 1.5pt solid #222; }
.title-bar { border-bottom: 1.5pt solid #222; padding: 6px; text-align: center; }
.title-bar h1 { font-size: 14pt; letter-spacing: 2px; color: #111; }
.title-bar p { font-size: 7pt; color: #666; margin-top: 2px; }
.header-row { display: flex; border-bottom: 1pt solid #222; }
.company-block { flex: 1; padding: 10px; border-right: 1pt solid #222; }
.company-block img { height: 46px; margin-bottom: 6px; object-fit: contain; }
.company-block .cname { font-size: 10pt; font-weight: 700; }
.company-block .cline { font-size: 8pt; color: #333; margin-top: 2px; }
.company-block .cgst { font-size: 8pt; font-weight: 700; margin-top: 4px; }
.meta-block { width: 220px; padding: 10px; }
.meta-row { display: flex; margin-bottom: 5px; }
.meta-label { width: 102px; font-size: 8pt; font-weight: 700; color: #444; }
.meta-value { font-size: 8pt; color: #111; flex: 1; }
.party-row { display: flex; border-bottom: 1pt solid #222; }
.party-block { flex: 1; padding: 10px; }
.party-label { font-size: 7pt; font-weight: 700; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
.party-name { font-size: 11pt; font-weight: 700; color: #111; margin-bottom: 3px; }
.party-line { font-size: 8pt; color: #333; margin-top: 2px; }
table { width: 100%; border-collapse: collapse; }
.table-wrap { border-bottom: 1pt solid #222; }
thead tr { background: #ececec; border-bottom: 1pt solid #222; }
th { padding: 6px 5px; font-size: 8pt; font-weight: 700; color: #333; text-align: left; }
td { padding: 7px 5px; font-size: 8pt; color: #111; border-bottom: 0.5pt solid #ddd; }
.col-sno { width: 28px; text-align: center; }
.col-hsn { width: 65px; text-align: center; }
.col-qty { width: 38px; text-align: center; }
.col-unit { width: 42px; text-align: center; }
.col-rate { width: 90px; text-align: right; }
.col-amt { width: 100px; text-align: right; font-weight: 600; }
.empty-row td { height: 20px; border-bottom: 0.5pt solid #ddd; }
.amount-words { display: flex; padding: 6px 10px; border-bottom: 1pt solid #222; background: #f9f9f9; }
.aw-label { font-size: 8pt; font-weight: 700; color: #444; margin-right: 8px; white-space: nowrap; }
.aw-value { font-size: 8pt; color: #111; }
.bottom-section { display: flex; border-bottom: 1pt solid #222; }
.bottom-left { flex: 1; padding: 10px; border-right: 1pt solid #222; }
.section-label { font-size: 7.5pt; font-weight: 700; color: #444; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
.bank-line { font-size: 8pt; color: #111; margin-bottom: 3px; }
.notes-text { font-size: 7.5pt; color: #666; line-height: 1.5; }
.divider-h { border-top: 0.5pt solid #ddd; margin: 8px 0; }
.bottom-right { width: 230px; }
.total-row { display: flex; justify-content: space-between; padding: 5px 12px; border-bottom: 0.5pt solid #ddd; }
.total-label { font-size: 8pt; color: #555; }
.total-value { font-size: 8pt; color: #111; text-align: right; }
.grand-row { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 0.5pt solid #222; background: #f0f0f0; }
.grand-label { font-size: 9pt; font-weight: 700; color: #111; }
.grand-value { font-size: 9pt; font-weight: 700; color: #111; }
.balance-row { display: flex; justify-content: space-between; padding: 6px 12px; background: #f0fdf4; }
.balance-label { font-size: 8pt; font-weight: 700; color: #111; }
.balance-value { font-size: 8pt; font-weight: 700; color: #16a34a; }
.tax-section { border-bottom: 1pt solid #222; }
.tax-section thead tr { background: #ececec; }
.tax-section th, .tax-section td { font-size: 7.5pt; padding: 4px 5px; }
.tax-section tfoot tr { background: #f0f0f0; font-weight: 700; }
.footer-section { display: flex; border-bottom: 1pt solid #222; }
.declaration-block { flex: 1; padding: 10px; border-right: 1pt solid #222; }
.declaration-text { font-size: 7pt; color: #666; line-height: 1.4; margin-top: 3px; }
.signature-block { width: 220px; padding: 10px; display: flex; flex-direction: column; align-items: flex-end; }
.sig-for { font-size: 8pt; color: #555; margin-bottom: 28px; }
.sig-line { width: 160px; border-top: 1pt solid #222; margin-bottom: 4px; }
.sig-name { font-size: 8.5pt; font-weight: 700; color: #111; }
.sig-title { font-size: 7.5pt; color: #666; }
.footer-note { padding: 5px; text-align: center; }
.footer-note p { font-size: 7pt; color: #888; }
</style>
</head>
<body>
<div class="page-wrap">
<div class="outer">

  <div class="title-bar">
    <h1>${docTitle}</h1>
    <p>${inv.taxMode === "COMPOSITION" ? "Composition taxable person, not eligible to collect tax on supplies" : "Original for Recipient"}</p>
  </div>

  <div class="header-row">
    <div class="company-block">
      <img src="${esc(t.logo || nestgstLogoBg)}" alt="${esc(t.companyName || "NestGST")}" />
      <div class="cname">${esc(t.companyName || "Business Name")}</div>
      ${sellerAddress ? `<div class="cline">${sellerAddress}</div>` : ""}
      ${t.email || t.mobile ? `<div class="cline">${t.email ? `Email: ${esc(t.email)}` : ""}${t.email && t.mobile ? " | " : ""}${t.mobile ? `Phone: ${esc(t.mobile)}` : ""}</div>` : ""}
      ${!isNonGst && t.gstin ? `<div class="cgst">GSTIN: ${esc(t.gstin)}</div>` : ""}
      <div class="cline">${t.pan ? `PAN: ${esc(t.pan)} | ` : ""}State: ${esc(t.state || "India")}</div>
    </div>
    <div class="meta-block">
      <div class="meta-row"><span class="meta-label">Invoice No.</span><span class="meta-value">: ${invoiceNumber}</span></div>
      <div class="meta-row"><span class="meta-label">Invoice Date</span><span class="meta-value">: ${invoiceDate}</span></div>
      <div class="meta-row"><span class="meta-label">Due Date</span><span class="meta-value">: ${dueDate}</span></div>
      <div class="meta-row"><span class="meta-label">Place of Supply</span><span class="meta-value">: ${esc(inv.placeOfSupply || t.state || "Counter")}</span></div>
      <div class="meta-row"><span class="meta-label">Supply Type</span><span class="meta-value">: ${isNonGst ? esc(inv.taxMode || "Non-GST") : isInterState ? "Inter-State (IGST)" : "Intra-State (CGST+SGST)"}</span></div>
      ${inv.reverseCharge ? `<div class="meta-row"><span class="meta-label">Reverse Charge</span><span class="meta-value">: Yes</span></div>` : ""}
    </div>
  </div>

  <div class="party-row">
    <div class="party-block">
      <div class="party-label">Bill To</div>
      <div class="party-name">${clientName}</div>
      ${clientAddress ? `<div class="party-line">${clientAddress}</div>` : ""}
      ${cust.email ? `<div class="party-line">Email: ${esc(cust.email)}</div>` : ""}
      ${cust.mobile ? `<div class="party-line">Phone: ${esc(cust.mobile)}</div>` : ""}
      ${cust.gstin ? `<div class="party-line" style="font-weight:700">GSTIN: ${esc(cust.gstin)}</div>` : ""}
      ${cust.pan ? `<div class="party-line">PAN: ${esc(cust.pan)}</div>` : ""}
    </div>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th class="col-sno">S.No</th>
          <th class="col-desc">Description of Goods / Services</th>
          <th class="col-hsn">HSN/SAC</th>
          <th class="col-qty">Qty</th>
          <th class="col-unit">Unit</th>
          <th class="col-rate">Rate (Rs.)</th>
          <th class="col-amt">Amount (Rs.)</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
        ${emptyRows}
      </tbody>
    </table>
  </div>

  <div class="amount-words">
    <span class="aw-label">Amount in Words:</span>
    <span class="aw-value">${numToWords(total)}</span>
  </div>

  <div class="bottom-section">
    <div class="bottom-left">
      <div class="section-label">Bank &amp; UPI Details</div>
      ${bank.bankName ? `<div class="bank-line">Bank Name &nbsp;&nbsp;&nbsp;: ${esc(bank.bankName)}</div>` : ""}
      ${bank.accountNumber ? `<div class="bank-line">Account No. &nbsp;: ${esc(bank.accountNumber)}</div>` : ""}
      ${bank.accountName ? `<div class="bank-line">Account Name : ${esc(bank.accountName)}</div>` : ""}
      ${bank.ifsc ? `<div class="bank-line">IFSC Code &nbsp;&nbsp;&nbsp;: ${esc(bank.ifsc)}</div>` : ""}
      ${t.upiId ? `<div class="bank-line">UPI ID &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: <b>${esc(t.upiId)}</b></div>` : ""}
      ${!bank.bankName && !t.upiId ? `<div class="bank-line">Payable via Cash / UPI / Bank Transfer</div>` : ""}
      <div class="divider-h"></div>
      <div class="section-label">Terms &amp; Notes</div>
      <div class="notes-text">
        ${inv.notes ? `${esc(inv.notes)}<br/>` : ""}
        1. Quote invoice number in all payment references.<br/>
        2. Subject to ${esc(t.city || t.state || "local")} jurisdiction.
      </div>
    </div>
    <div class="bottom-right">
      <div class="total-row"><span class="total-label">Subtotal</span><span class="total-value">${fmt(subTotal)}</span></div>
      ${Number(inv.discountAmount || 0) > 0 ? `<div class="total-row"><span class="total-label">Discount</span><span class="total-value">-${fmt(inv.discountAmount)}</span></div>` : ""}
      ${
        !isNonGst
          ? isInterState
            ? `<div class="total-row"><span class="total-label">IGST</span><span class="total-value">${fmt(igst)}</span></div>`
            : `<div class="total-row"><span class="total-label">CGST</span><span class="total-value">${fmt(cgst)}</span></div>
               <div class="total-row"><span class="total-label">SGST</span><span class="total-value">${fmt(sgst)}</span></div>`
          : ""
      }
      ${Number(inv.roundOff || 0) !== 0 ? `<div class="total-row"><span class="total-label">Round Off</span><span class="total-value">${fmt(inv.roundOff)}</span></div>` : ""}
      <div class="grand-row"><span class="grand-label">Grand Total</span><span class="grand-value">${fmt(total)}</span></div>
      <div class="total-row"><span class="total-label">(−) Amount Paid</span><span class="total-value">${fmt(paid)}</span></div>
      <div class="balance-row"><span class="balance-label">Balance Due</span><span class="balance-value">${fmt(balance)}</span></div>
    </div>
  </div>

  ${
    !isNonGst && hsnList.length > 0
      ? `<div class="tax-section">
          <table>
            <thead>${taxHeader}</thead>
            <tbody>${taxRows}</tbody>
            <tfoot>
              ${
                isInterState
                  ? `<tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${fmt(subTotal)}</strong></td><td></td><td style="text-align:right"><strong>${fmt(igst)}</strong></td><td style="text-align:right"><strong>${fmt(igst)}</strong></td></tr>`
                  : `<tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${fmt(subTotal)}</strong></td><td></td><td style="text-align:right"><strong>${fmt(cgst)}</strong></td><td></td><td style="text-align:right"><strong>${fmt(sgst)}</strong></td><td style="text-align:right"><strong>${fmt(taxAmt)}</strong></td></tr>`
              }
            </tfoot>
          </table>
        </div>`
      : ""
  }

  <div class="footer-section">
    <div class="declaration-block">
      <div class="section-label">Declaration</div>
      <div class="declaration-text">
        We declare that this invoice shows the actual price of the goods/services described
        and that all particulars are true and correct.<br/>
        All disputes are subject to ${esc(t.city || t.state || "local")} jurisdiction only.
      </div>
    </div>
    <div class="signature-block">
      <div class="sig-for">For ${esc(t.companyName || "Business")}</div>
      <div class="sig-line"></div>
      <div class="sig-name">Authorised Signatory</div>
      <div class="sig-title">${esc(t.companyName || "")}</div>
    </div>
  </div>

  <div class="footer-note">
    <p>This is a computer-generated invoice and does not require a physical signature.</p>
  </div>

</div>
</div>
</body>
</html>`;
}
