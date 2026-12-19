const mongoose = require("mongoose");

const journalLineSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ChartOfAccount",
    required: true,
  },
  accountCode: String,
  accountName: String,
  debit: { type: Number, default: 0 },
  credit: { type: Number, default: 0 },
  narration: String,
  costCenter: String,
});

const journalEntrySchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    entryNumber: { type: String, required: true },
    date: { type: Date, required: true },
    description: { type: String, required: true },
    reference: String,
    refType: {
      type: String,
      enum: ["INVOICE", "BILL", "PAYMENT", "SALARY", "MANUAL", "OPENING"],
    },
    refId: mongoose.Schema.Types.ObjectId,
    status: {
      type: String,
      enum: ["DRAFT", "POSTED", "VOIDED"],
      default: "DRAFT",
    },
    lines: [journalLineSchema],
    totalDebit: { type: Number, default: 0 },
    totalCredit: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

journalEntrySchema.index({ tenantId: 1, entryNumber: 1 }, { unique: true });
journalEntrySchema.index({ tenantId: 1, date: -1 });

module.exports = mongoose.model("JournalEntry", journalEntrySchema);
