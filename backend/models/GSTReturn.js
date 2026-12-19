const mongoose = require("mongoose");

const gstReturnSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    returnType: {
      type: String,
      enum: ["GSTR1", "GSTR3B", "GSTR9"],
      required: true,
    },
    financialYear: { type: String, required: true },
    period: { type: String, required: true }, // Apr, May, etc.
    fromDate: Date,
    toDate: Date,
    status: {
      type: String,
      enum: ["NOT_FILED", "FILED", "ACCEPTED", "REJECTED"],
      default: "NOT_FILED",
    },
    filedDate: Date,
    arn: String,
    data: mongoose.Schema.Types.Mixed,
    summary: {
      totalTaxable: Number,
      igst: Number,
      cgst: Number,
      sgst: Number,
      cess: Number,
      totalTax: Number,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

gstReturnSchema.index(
  { tenantId: 1, returnType: 1, financialYear: 1, period: 1 },
  { unique: true },
);

module.exports = mongoose.model("GSTReturn", gstReturnSchema);
