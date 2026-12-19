const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");
const User = require("../models/User");
const Tenant = require("../models/Tenant");
const Branch = require("../models/Branch");
const ChartOfAccount = require("../models/ChartOfAccount");
const OTP = require("../models/OTP");
const { protect } = require("../middleware/auth");
const {
  signAccessToken,
  getCurrentFY,
  DEFAULT_COA,
  DEFAULT_TAX_RATES,
} = require("../utils/helpers");
const { validateGSTIN } = require("../utils/taxEngine");
const {
  sendWelcomeEmail,
  sendOTPEmail,
  sendPasswordResetEmail,
} = require("../services/emailService");

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const {
      companyName,
      gstin,
      gstType = "NON_GST",
      industryProfile = "GENERAL",
      state,
      mobile,
      email,
      password,
      ownerName,
    } = req.body;

    if (!companyName || !mobile || !email || !password || !ownerName) {
      return res.status(400).json({
        message: "Company name, owner name, email, mobile, and password are required",
      });
    }

    const cleanGstin = gstin ? gstin.trim().toUpperCase() : "";
    let resolvedGstType = gstType;
    let resolvedState = state || "";

    if (cleanGstin) {
      const check = validateGSTIN(cleanGstin);
      if (!check.valid) {
        return res.status(400).json({ message: check.error });
      }
      if (await Tenant.findOne({ gstin: cleanGstin })) {
        return res.status(409).json({ message: "GSTIN already registered" });
      }
      if (!resolvedState) resolvedState = check.stateName;
      if (resolvedGstType === "NON_GST" || resolvedGstType === "UNREGISTERED") {
        resolvedGstType = "REGULAR";
      }
    } else if (["REGULAR", "COMPOSITION", "SEZ"].includes(resolvedGstType)) {
      return res.status(400).json({
        message: "GSTIN is required for Regular, Composition, or SEZ registration",
      });
    }

    if (await Tenant.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ message: "Email already registered" });

    const slug =
      companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      uuid().slice(0, 6);

    const isNonGst = ["NON_GST", "UNREGISTERED"].includes(resolvedGstType);
    const tenant = await Tenant.create({
      companyName,
      slug,
      ...(cleanGstin && { gstin: cleanGstin }),
      gstType: resolvedGstType,
      industryProfile,
      state: resolvedState,
      email: email.toLowerCase(),
      mobile,
      status: "TRIAL",
      plan: "STARTER",
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      currentFY: getCurrentFY(),
      settings: {
        invoicePrefix: isNonGst ? "CM" : "INV",
        enableHsnSac: !isNonGst,
        simpleCounterMode: industryProfile === "MICRO_RETAIL",
        printTemplate: industryProfile === "MICRO_RETAIL" || industryProfile === "RESTAURANT" ? "THERMAL_80MM" : "A4",
      },
    });

    const branch = await Branch.create({
      tenantId: tenant._id,
      name: "Head Office",
      isDefault: true,
    });

    const user = await User.create({
      tenantId: tenant._id,
      branchId: branch._id,
      email: email.toLowerCase(),
      password,
      name: ownerName,
      role: "COMPANY_OWNER",
      status: "ACTIVE",
    });

    // Seed CoA
    await ChartOfAccount.insertMany(
      DEFAULT_COA.map((a) => ({ ...a, tenantId: tenant._id, isSystem: true })),
    );

    // Send email OTP
    const otp = await OTP.create({
      tenantId: tenant._id,
      email: email.toLowerCase(),
      code: Math.floor(100000 + Math.random() * 900000).toString(),
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    sendOTPEmail(email, otp.code, companyName).catch(console.error);
    sendWelcomeEmail(email, ownerName, companyName, resolvedGstType).catch(console.error);
    console.log(`[DEV] Email OTP for ${email}: ${otp.code}`);

    res.status(201).json({
      message: "Registration successful. Verify your email to continue.",
      tenantId: tenant._id,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email: email.toLowerCase() })
      .select("+password +twoFASecret")
      .populate("tenantId", "companyName status plan slug gstType industryProfile upiId state settings");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    if (user.status === "SUSPENDED")
      return res.status(401).json({ message: "Account suspended" });
    if (user.tenantId?.status === "SUSPENDED")
      return res.status(401).json({ message: "Company suspended" });

    // Brute-force lockout check
    if (user.lockUntil && new Date() < user.lockUntil) {
      const mins = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked due to failed logins. Try again in ${mins} min.`,
      });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return res.status(401).json({ message: "Invalid credentials" });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    if (user.twoFAEnabled) {
      await user.save();
      const pendingToken = jwt.sign(
        { id: user._id, purpose: "2fa" },
        process.env.JWT_SECRET,
        { expiresIn: "5m" },
      );
      return res.json({ requires2FA: true, pendingToken });
    }

    const sid = uuid();
    const accessToken = signAccessToken({
      id: user._id,
      tenantId: user.tenantId._id,
      role: user.role,
      sid,
    });
    const refreshToken = uuid();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    user.sessions = (user.sessions || []).slice(-9);
    user.sessions.push({
      sid,
      userAgent: req.headers["user-agent"] || "Unknown",
      ip: req.ip,
      createdAt: new Date(),
      lastActiveAt: new Date(),
    });
    user.refreshTokens.push({ token: refreshToken, expiresAt });
    user.lastLogin = new Date();
    await user.save();

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId._id,
        branchId: user.branchId,
        tenant: user.tenantId,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/2fa/verify
router.post("/2fa/verify", async (req, res) => {
  try {
    const { pendingToken, code } = req.body;
    if (!pendingToken || !code) {
      return res.status(400).json({ message: "Token and 2FA code required" });
    }
    const decoded = jwt.verify(pendingToken, process.env.JWT_SECRET);
    if (decoded.purpose !== "2fa") {
      return res.status(401).json({ message: "Invalid 2FA token" });
    }
    const user = await User.findById(decoded.id)
      .select("+twoFASecret")
      .populate("tenantId", "companyName status plan slug gstType industryProfile upiId state settings");
    if (!user) return res.status(401).json({ message: "User not found" });

    const { verifyTotpCode } = require("../utils/totp");
    const crypto = require("crypto");
    let verified = verifyTotpCode(user.twoFASecret, code);
    if (!verified && Array.isArray(user.backupCodes)) {
      const codeHash = crypto.createHash("sha256").update(String(code).trim().toUpperCase()).digest("hex");
      const match = user.backupCodes.find((b) => !b.used && b.codeHash === codeHash);
      if (match) {
        match.used = true;
        verified = true;
      }
    }
    if (!verified) {
      return res.status(401).json({ message: "Invalid 2FA or backup code" });
    }

    const sid = uuid();
    const accessToken = signAccessToken({
      id: user._id,
      tenantId: user.tenantId._id,
      role: user.role,
      sid,
    });
    const refreshToken = uuid();
    user.sessions = (user.sessions || []).slice(-9);
    user.sessions.push({
      sid,
      userAgent: req.headers["user-agent"] || "Unknown",
      ip: req.ip,
      createdAt: new Date(),
      lastActiveAt: new Date(),
    });
    user.refreshTokens.push({
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    user.lastLogin = new Date();
    await user.save();

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId._id,
        branchId: user.branchId,
        tenant: user.tenantId,
      },
    });
  } catch (err) {
    res.status(401).json({ message: err.message || "2FA verification failed" });
  }
});

// POST /api/auth/refresh
router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ message: "Refresh token required" });

    const user = await User.findOne({
      "refreshTokens.token": refreshToken,
      "refreshTokens.expiresAt": { $gt: new Date() },
    });
    if (!user)
      return res
        .status(401)
        .json({ message: "Invalid or expired refresh token" });

    // Rotate token
    user.refreshTokens = user.refreshTokens.filter(
      (t) => t.token !== refreshToken,
    );
    const newRefresh = uuid();
    user.refreshTokens.push({
      token: newRefresh,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    await user.save();

    const accessToken = signAccessToken({
      id: user._id,
      tenantId: user.tenantId,
      role: user.role,
    });
    res.json({ accessToken, refreshToken: newRefresh });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/verify-otp
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, mobile, code, type } = req.body;
    const otp = await OTP.findOne({
      email,
      mobile,
      code,
      type,
      used: false,
      expiresAt: { $gt: new Date() },
    });
    if (!otp)
      return res.status(400).json({ message: "Invalid or expired OTP" });

    otp.used = true;
    await otp.save();

    if (type === "EMAIL_VERIFY" && otp.tenantId) {
      await Tenant.findByIdAndUpdate(otp.tenantId, { emailVerified: true });
    }
    if (type === "MOBILE_VERIFY" && otp.tenantId) {
      await Tenant.findByIdAndUpdate(otp.tenantId, { mobileVerified: true });
    }

    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/logout
router.post("/logout", protect, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    req.user.refreshTokens = req.user.refreshTokens.filter(
      (t) => t.token !== refreshToken,
    );
    await req.user.save();
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
    },
    tenant: req.tenant,
  });
});

module.exports = router;
