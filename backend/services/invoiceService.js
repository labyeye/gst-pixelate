const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const Customer = require("../models/Customer");
const KhataTransaction = require("../models/KhataTransaction");
const AuditLog = require("../models/AuditLog");

/**
 * Deduct inventory for an invoice (including BOM raw materials if configured).
 * Skips products with trackInventory === false.
 */
async function deductStockForInvoice(invoice, userId, partyName = "Customer") {
  if (invoice.stockDeducted) return;

  for (const item of invoice.lineItems) {
    if (!item.productId) continue;
    const product = await Product.findOne({ _id: item.productId, tenantId: invoice.tenantId });
    if (!product || product.trackInventory === false) continue;

    // If product has BOM raw materials, deduct each component
    if (Array.isArray(product.bom) && product.bom.length > 0) {
      for (const comp of product.bom) {
        const rawProd = await Product.findOne({ _id: comp.productId, tenantId: invoice.tenantId });
        if (!rawProd || rawProd.trackInventory === false) continue;
        const deductQty = +(item.quantity * (comp.qty || 1)).toFixed(3);
        const before = rawProd.currentStock;
        const after = Math.max(0, +(before - deductQty).toFixed(3));
        rawProd.currentStock = after;
        await rawProd.save();

        await StockMovement.create({
          tenantId: invoice.tenantId,
          productId: rawProd._id,
          type: "OUTWARD_SALE",
          qty: deductQty,
          rate: rawProd.purchasePrice || 0,
          value: +(deductQty * (rawProd.purchasePrice || 0)).toFixed(2),
          refModel: "GSTInvoice",
          refId: invoice._id,
          refNumber: invoice.invoiceNumber,
          party: `${partyName} (BOM: ${product.name})`,
          stockBefore: before,
          stockAfter: after,
          createdBy: userId,
        });
      }
    }

    const stockBefore = product.currentStock;
    const stockAfter = Math.max(0, +(stockBefore - item.quantity).toFixed(3));
    product.currentStock = stockAfter;
    await product.save();

    await StockMovement.create({
      tenantId: invoice.tenantId,
      productId: item.productId,
      type: "OUTWARD_SALE",
      qty: item.quantity,
      rate: item.rate,
      value: +(item.quantity * item.rate).toFixed(2),
      refModel: "GSTInvoice",
      refId: invoice._id,
      refNumber: invoice.invoiceNumber,
      party: partyName,
      stockBefore,
      stockAfter,
      createdBy: userId,
    });
  }

  invoice.stockDeducted = true;
  await invoice.save();
}

/**
 * Reverse previously deducted stock when an invoice/challan is cancelled or returned via Credit Note.
 */
async function reverseStockForInvoice(invoice, userId, partyName = "Customer") {
  if (!invoice.stockDeducted) return;

  for (const item of invoice.lineItems) {
    if (!item.productId) continue;
    const product = await Product.findOne({ _id: item.productId, tenantId: invoice.tenantId });
    if (!product || product.trackInventory === false) continue;

    if (Array.isArray(product.bom) && product.bom.length > 0) {
      for (const comp of product.bom) {
        const rawProd = await Product.findOne({ _id: comp.productId, tenantId: invoice.tenantId });
        if (!rawProd || rawProd.trackInventory === false) continue;
        const restoreQty = +(item.quantity * (comp.qty || 1)).toFixed(3);
        const before = rawProd.currentStock;
        const after = +(before + restoreQty).toFixed(3);
        rawProd.currentStock = after;
        await rawProd.save();

        await StockMovement.create({
          tenantId: invoice.tenantId,
          productId: rawProd._id,
          type: "INWARD_RETURN",
          qty: restoreQty,
          rate: rawProd.purchasePrice || 0,
          value: +(restoreQty * (rawProd.purchasePrice || 0)).toFixed(2),
          refModel: "GSTInvoice",
          refId: invoice._id,
          refNumber: invoice.invoiceNumber,
          party: `${partyName} (Cancel Reversal)`,
          stockBefore: before,
          stockAfter: after,
          createdBy: userId,
        });
      }
    }

    const stockBefore = product.currentStock;
    const stockAfter = +(stockBefore + item.quantity).toFixed(3);
    product.currentStock = stockAfter;
    await product.save();

    await StockMovement.create({
      tenantId: invoice.tenantId,
      productId: item.productId,
      type: "INWARD_RETURN",
      qty: item.quantity,
      rate: item.rate,
      value: +(item.quantity * item.rate).toFixed(2),
      refModel: "GSTInvoice",
      refId: invoice._id,
      refNumber: invoice.invoiceNumber,
      party: `${partyName} (Cancel Reversal)`,
      stockBefore,
      stockAfter,
      createdBy: userId,
    });
  }

  invoice.stockDeducted = false;
  await invoice.save();
}

/**
 * Record a Khata (udhaar) debit or credit entry against a customer.
 */
async function recordKhataEntry({
  tenantId,
  customerId,
  type,
  amount,
  mode = "KHATA",
  reference = "",
  invoiceId = null,
  invoiceNumber = "",
  notes = "",
  userId,
}) {
  if (!customerId || !amount || amount <= 0) return null;
  const delta = type === "DEBIT" ? amount : -amount;
  const customer = await Customer.findOneAndUpdate(
    { _id: customerId, tenantId },
    { $inc: { khataBalance: delta }, $set: { lastKhataAt: new Date() } },
    { new: true },
  );
  if (!customer) return null;

  return KhataTransaction.create({
    tenantId,
    customerId,
    type,
    amount,
    balanceAfter: +customer.khataBalance.toFixed(2),
    mode,
    reference,
    invoiceId,
    invoiceNumber,
    notes,
    createdBy: userId,
  });
}

async function logAudit({
  tenantId,
  userId,
  action,
  module = "INVOICES",
  entityId,
  entityType = "GSTInvoice",
  description,
  oldData,
  newData,
}) {
  try {
    await AuditLog.create({
      tenantId,
      userId,
      action,
      module,
      entityId,
      entityType,
      description,
      oldData,
      newData,
      isImmutable: true,
    });
  } catch (err) {
    console.error("AuditLog write failed:", err.message);
  }
}

module.exports = {
  deductStockForInvoice,
  reverseStockForInvoice,
  recordKhataEntry,
  logAudit,
};
