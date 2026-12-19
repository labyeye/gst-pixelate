const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    email: { type: String, required: true, lowercase: true },
    password: { type: String, required: true, select: false },
    name: { type: String, required: true },
    mobile: String,
    role: {
      type: String,
      enum: [
        "COMPANY_OWNER",
        "ADMIN",
        "ACCOUNTANT",
        "SALES_MANAGER",
        "INVENTORY_MANAGER",
        "BRANCH_MANAGER",
        "VIEWER",
      ],
      default: "VIEWER",
    },
    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "INVITED", "SUSPENDED"],
      default: "ACTIVE",
    },
    avatar: String,
    lastLogin: Date,
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    twoFAEnabled: { type: Boolean, default: false },
    twoFASecret: { type: String, select: false },
    backupCodes: [{ codeHash: String, used: { type: Boolean, default: false } }],
    sessions: [
      {
        sid: String,
        userAgent: String,
        ip: String,
        createdAt: { type: Date, default: Date.now },
        lastActiveAt: { type: Date, default: Date.now },
      },
    ],
    refreshTokens: [{ token: String, expiresAt: Date }],
  },
  { timestamps: true },
);

userSchema.index({ tenantId: 1, email: 1 }, { unique: true });

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plainText) {
  return bcrypt.compare(plainText, this.password);
};

module.exports = mongoose.model("User", userSchema);
