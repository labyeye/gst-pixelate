const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    category: { type: String, required: true, trim: true }, // Raw Material, Rent, Milk/Tea, Electricity, Staff, Misc
    description: { type: String, required: true },
    vendorName: String,
    amount: { type: Number, required: true },
    gstAmount: { type: Number, default: 0 },
    paymentMode: {
      type: String,
      enum: ["CASH", "UPI", "BANK", "CARD", "CHEQUE"],
      default: "CASH",
    },
    expenseDate: { type: Date, default: Date.now },
    reference: String,
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

expenseSchema.index({ tenantId: 1, expenseDate: -1 });

module.exports = mongoose.model("Expense", expenseSchema);
