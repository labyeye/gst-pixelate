const mongoose = require("mongoose");

const coaSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    code: { type: String, required: true },
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"],
      required: true,
    },
    subType: String,
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "ChartOfAccount" },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0 },
  },
  { timestamps: true },
);

coaSchema.index({ tenantId: 1, code: 1 }, { unique: true });

module.exports = mongoose.model("ChartOfAccount", coaSchema);
