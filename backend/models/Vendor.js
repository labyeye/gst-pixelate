const mongoose = require("mongoose");

const vendorSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    name: { type: String, required: true },
    gstin: { type: String, uppercase: true },
    pan: String,
    email: String,
    mobile: String,
    address: String,
    city: String,
    state: String,
    pincode: String,
    creditDays: { type: Number, default: 30 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

vendorSchema.index({ tenantId: 1 });

module.exports = mongoose.model("Vendor", vendorSchema);
