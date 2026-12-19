const mongoose = require("mongoose");

const branchSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    name: { type: String, required: true },
    gstin: String,
    address: String,
    city: String,
    state: String,
    pincode: String,
    mobile: String,
    email: String,
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

branchSchema.index({ tenantId: 1 });

module.exports = mongoose.model("Branch", branchSchema);
