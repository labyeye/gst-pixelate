const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant" },
  email: String,
  mobile: String,
  code: { type: String, required: true },
  type: { type: String, required: true }, // EMAIL_VERIFY | MOBILE_VERIFY | PASSWORD_RESET
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: 3600 }, // auto-delete after 1h
});

module.exports = mongoose.model("OTP", otpSchema);
