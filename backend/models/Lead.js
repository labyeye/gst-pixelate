const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    name: { type: String, required: true },
    email: String,
    mobile: String,
    company: String,
    source: {
      type: String,
      enum: [
        "WEBSITE",
        "REFERRAL",
        "COLD_CALL",
        "SOCIAL",
        "EXHIBITION",
        "OTHER",
      ],
    },
    status: {
      type: String,
      enum: [
        "NEW",
        "CONTACTED",
        "QUALIFIED",
        "PROPOSAL",
        "NEGOTIATION",
        "WON",
        "LOST",
      ],
      default: "NEW",
    },
    value: Number,
    notes: String,
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    nextFollowUp: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

leadSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model("Lead", leadSchema);
