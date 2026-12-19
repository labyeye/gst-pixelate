const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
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
    creditLimit: { type: Number, default: 0 },
    creditDays: { type: Number, default: 30 },
    khataBalance: { type: Number, default: 0 },
    lastKhataAt: Date,
    loyaltyPoints: { type: Number, default: 0 },
    priceTier: {
      type: String,
      enum: ["RETAIL", "WHOLESALE", "DISTRIBUTOR", "VIP"],
      default: "RETAIL",
    },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

customerSchema.index({ tenantId: 1 });
customerSchema.index({ tenantId: 1, gstin: 1 });

module.exports = mongoose.model("Customer", customerSchema);
