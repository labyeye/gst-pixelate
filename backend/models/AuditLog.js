const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: { type: String, required: true },
  module: { type: String, required: true },
  entityId: mongoose.Schema.Types.ObjectId,
  entityType: String,
  description: String,
  oldData: mongoose.Schema.Types.Mixed,
  newData: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
  isImmutable: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

auditLogSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
