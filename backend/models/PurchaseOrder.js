const mongoose = require("mongoose");

const poLineSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  description: { type: String, required: true },
  hsnSac: String,
  quantity: { type: Number, required: true },
  receivedQty: { type: Number, default: 0 },
  unit: { type: String, default: "NOS" },
  rate: { type: Number, required: true },
  taxableAmount: { type: Number, default: 0 },
  gstRate: { type: Number, default: 18 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  total: { type: Number, required: true },
});

const purchaseOrderSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    orderNumber: { type: String, required: true },
    orderDate: { type: Date, required: true },
    expectedDeliveryDate: Date,
    placeOfSupply: String,
    status: {
      type: String,
      enum: [
        "DRAFT",
        "SENT",
        "ACKNOWLEDGED",
        "PARTIALLY_RECEIVED",
        "RECEIVED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },
    subTotal: { type: Number, default: 0 },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    lineItems: [poLineSchema],
    billIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "PurchaseBill" }],
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

purchaseOrderSchema.index({ tenantId: 1, orderNumber: 1 }, { unique: true });
purchaseOrderSchema.index({ tenantId: 1, vendorId: 1 });
purchaseOrderSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema);
