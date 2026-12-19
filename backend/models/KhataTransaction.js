const mongoose = require("mongoose");

const khataTransactionSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    type: {
      type: String,
      enum: ["DEBIT", "CREDIT", "ADJUSTMENT"], // DEBIT = udhaar given, CREDIT = payment received
      required: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    mode: {
      type: String,
      enum: ["KHATA", "CASH", "UPI", "BANK", "CHEQUE", "ADJUSTMENT"],
      default: "KHATA",
    },
    reference: String,
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: "GSTInvoice" },
    invoiceNumber: String,
    notes: String,
    date: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

khataTransactionSchema.index({ tenantId: 1, customerId: 1, date: -1 });

module.exports = mongoose.model("KhataTransaction", khataTransactionSchema);
