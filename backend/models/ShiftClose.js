const mongoose = require("mongoose");

const shiftCloseSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    openedAt: { type: Date, default: Date.now },
    closedAt: Date,
    status: { type: String, enum: ["OPEN", "CLOSED"], default: "OPEN" },
    openingCash: { type: Number, default: 0 },
    expectedCash: { type: Number, default: 0 },
    actualCash: { type: Number, default: 0 },
    cashVariance: { type: Number, default: 0 },
    totalCashSales: { type: Number, default: 0 },
    totalUpiSales: { type: Number, default: 0 },
    totalCardBankSales: { type: Number, default: 0 },
    totalKhataSales: { type: Number, default: 0 },
    totalExpensesPaidInCash: { type: Number, default: 0 },
    totalBills: { type: Number, default: 0 },
    lastTokenNumber: { type: Number, default: 0 },
    notes: String,
  },
  { timestamps: true },
);

shiftCloseSchema.index({ tenantId: 1, status: 1, openedAt: -1 });

module.exports = mongoose.model("ShiftClose", shiftCloseSchema);
