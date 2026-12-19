const mongoose = require("mongoose");

const billLineSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  description: { type: String, required: true },
  hsnSac: String,
  quantity: { type: Number, required: true },
  unit: { type: String, default: "NOS" },
  rate: { type: Number, required: true },
  taxableAmount: { type: Number, required: true },
  gstRate: { type: Number, required: true },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  cess: { type: Number, default: 0 },
  total: { type: Number, required: true },
});

const purchaseBillSchema = new mongoose.Schema(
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
    purchaseOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseOrder",
    },
    billNumber: { type: String, required: true },
    billDate: { type: Date, required: true },
    dueDate: Date,
    placeOfSupply: String,

    subTotal: { type: Number, required: true },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    cessAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "PARTIAL", "PAID"],
      default: "PENDING",
    },
    paidAmount: { type: Number, default: 0 },

    lineItems: [billLineSchema],
    ocrData: mongoose.Schema.Types.Mixed,
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

purchaseBillSchema.index({ tenantId: 1, billDate: -1 });
purchaseBillSchema.index({ tenantId: 1, vendorId: 1 });

module.exports = mongoose.model("PurchaseBill", purchaseBillSchema);
