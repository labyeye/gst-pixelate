const router = require("express").Router();
const crypto = require("crypto");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { protect, authorize } = require("../middleware/auth");
const {
  generateTotpSecret,
  verifyTotpCode,
  buildOtpAuthUri,
} = require("../utils/totp");
const { logAudit } = require("../services/invoiceService");

// GET /api/security/sessions — list active sessions for current user
router.get("/sessions", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("sessions twoFAEnabled backupCodes");
    res.json({
      currentSessionId: req.sessionId || null,
      twoFAEnabled: Boolean(user?.twoFAEnabled),
      unusedBackupCodes: (user?.backupCodes || []).filter((b) => !b.used).length,
      sessions: (user?.sessions || []).slice().reverse(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/security/sessions — revoke all OTHER sessions
router.delete("/sessions", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.sessions = (user.sessions || []).filter((s) => s.sid === req.sessionId);
    await user.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "SESSIONS_REVOKED_ALL",
      module: "SECURITY",
      entityId: req.user._id,
      entityType: "User",
      description: "Revoked all other active sessions",
    });

    res.json({ message: "All other sessions revoked" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/security/sessions/:sid — revoke a specific session
router.delete("/sessions/:sid", protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { sessions: { sid: req.params.sid } },
    });
    res.json({ message: "Session revoked" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/security/change-password
router.post("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({
        message: "Current password and a new password (min 8 chars) are required",
      });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    // Revoke other sessions on password change
    user.sessions = (user.sessions || []).filter((s) => s.sid === req.sessionId);
    await user.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "PASSWORD_CHANGED",
      module: "SECURITY",
      entityId: req.user._id,
      entityType: "User",
      description: "User changed password and revoked other sessions",
    });

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/security/2fa/setup
router.post("/2fa/setup", protect, async (req, res) => {
  try {
    const secret = generateTotpSecret();
    await User.findByIdAndUpdate(req.user._id, { twoFASecret: secret });
    const otpauthUri = buildOtpAuthUri({
      secret,
      email: req.user.email,
      issuer: "NestGST",
    });
    res.json({ secret, otpauthUri });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/security/2fa/enable
router.post("/2fa/enable", protect, async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id).select("+twoFASecret");
    if (!user?.twoFASecret) {
      return res.status(400).json({ message: "Run 2FA setup first" });
    }
    if (!verifyTotpCode(user.twoFASecret, code)) {
      return res.status(400).json({ message: "Invalid 6-digit authenticator code" });
    }

    user.twoFAEnabled = true;
    await user.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "2FA_ENABLED",
      module: "SECURITY",
      entityId: req.user._id,
      entityType: "User",
      description: "Enabled TOTP Two-Factor Authentication",
    });

    res.json({ message: "2FA enabled successfully", twoFAEnabled: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/security/2fa/disable
router.post("/2fa/disable", protect, async (req, res) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.comparePassword(password || ""))) {
      return res.status(401).json({ message: "Valid password required to disable 2FA" });
    }
    user.twoFAEnabled = false;
    user.twoFASecret = undefined;
    await user.save();

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "2FA_DISABLED",
      module: "SECURITY",
      entityId: req.user._id,
      entityType: "User",
      description: "Disabled Two-Factor Authentication",
    });

    res.json({ message: "2FA disabled", twoFAEnabled: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/security/backup-codes
router.post("/backup-codes", protect, async (req, res) => {
  try {
    const plainCodes = Array.from({ length: 8 }, () =>
      crypto.randomBytes(4).toString("hex").toUpperCase(),
    );
    const hashed = plainCodes.map((c) => ({
      codeHash: crypto.createHash("sha256").update(c).digest("hex"),
      used: false,
    }));

    await User.findByIdAndUpdate(req.user._id, { backupCodes: hashed });

    await logAudit({
      tenantId: req.tenant._id,
      userId: req.user._id,
      action: "BACKUP_CODES_GENERATED",
      module: "SECURITY",
      entityId: req.user._id,
      entityType: "User",
      description: "Generated 8 one-time recovery backup codes",
    });

    res.json({ codes: plainCodes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/security/audit-logs — immutable audit trail for owners/admins
router.get(
  "/audit-logs",
  protect,
  authorize("COMPANY_OWNER", "ADMIN", "ACCOUNTANT"),
  async (req, res) => {
    try {
      const { module: mod, limit = 50 } = req.query;
      const filter = { tenantId: req.tenant._id };
      if (mod) filter.module = mod;

      const logs = await AuditLog.find(filter)
        .populate("userId", "name email role")
        .sort({ createdAt: -1 })
        .limit(Math.min(Number(limit) || 50, 200));

      res.json({ logs });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

module.exports = router;
