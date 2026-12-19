const mongoose = require("mongoose");

const soLineSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  description: { type: String, required: true },
  hsnSac: String,
  quantity: { type: Number, required: true },
  unit: { type: String, default: "NOS" },
  rate: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  taxableAmount: Number,
  gstRate: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  total: { type: Number, required: true },
});

const salesOrderSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    orderNumber: { type: String, required: true },
    orderDate: { type: Date, required: true },
    deliveryDate: Date,
    placeOfSupply: String,
    status: {
      type: String,
      enum: [
        "DRAFT",
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },
    subTotal: { type: Number, default: 0 },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    lineItems: [soLineSchema],
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: "GSTInvoice" },
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

salesOrderSchema.index({ tenantId: 1, orderNumber: 1 }, { unique: true });
salesOrderSchema.index({ tenantId: 1, customerId: 1 });

module.exports = mongoose.model("SalesOrder", salesOrderSchema);
