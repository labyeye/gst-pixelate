const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown" },
    type: {
      type: String,
      enum: [
        "OPENING",
        "INWARD_PURCHASE",
        "INWARD_GRN",
        "INWARD_RETURN",
        "INWARD_TRANSFER",
        "OUTWARD_SALE",
        "OUTWARD_CHALLAN",
        "OUTWARD_RETURN",
        "OUTWARD_TRANSFER",
        "ADJUSTMENT_ADD",
        "ADJUSTMENT_SUB",
      ],
      required: true,
    },
    qty: { type: Number, required: true },
    rate: { type: Number, default: 0 },
    value: { type: Number, default: 0 },
    refModel: {
      type: String,
      enum: [
        "PurchaseBill",
        "GSTInvoice",
        "PurchaseOrder",
        "StockTransfer",
        null,
      ],
    },
    refId: { type: mongoose.Schema.Types.ObjectId },
    refNumber: String,
    party: String,
    stockBefore: { type: Number, default: 0 },
    stockAfter: { type: Number, default: 0 },
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

stockMovementSchema.index({ tenantId: 1, productId: 1, createdAt: -1 });
stockMovementSchema.index({ tenantId: 1, createdAt: -1 });
stockMovementSchema.index({ refId: 1 });

module.exports = mongoose.model("StockMovement", stockMovementSchema);
