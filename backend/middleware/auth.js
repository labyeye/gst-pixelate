const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Tenant = require("../models/Tenant");
const GSTInvoice = require("../models/GSTInvoice");

const PLAN_LIMITS = {
  MICRO_1L: { maxUsers: 2, maxMonthlySales: 100000, maxInvoices: null },
  GROWTH_5L: { maxUsers: 5, maxMonthlySales: 500000, maxInvoices: null },
  SCALE_10L: { maxUsers: 15, maxMonthlySales: 1000000, maxInvoices: null },
  UNLIMITED: { maxUsers: null, maxMonthlySales: null, maxInvoices: null },
  STARTER: { maxUsers: 5, maxMonthlySales: 100000, maxInvoices: 1000 },
  GROWTH: { maxUsers: 25, maxMonthlySales: 500000, maxInvoices: null },
  ENTERPRISE: { maxUsers: null, maxMonthlySales: null, maxInvoices: null },
};

exports.protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password -refreshTokens");
    if (!user || user.status === "SUSPENDED")
      return res.status(401).json({ message: "Account suspended or not found" });

    if (decoded.sid) {
      const sessionAlive = (user.sessions || []).some((s) => s.sid === decoded.sid);
      if (!sessionAlive) {
        return res.status(401).json({ message: "Session has been revoked. Please sign in again." });
      }
      req.sessionId = decoded.sid;
    }

    const tenant = await Tenant.findById(user.tenantId);
    if (!tenant || tenant.status === "SUSPENDED")
      return res.status(403).json({ message: "Company account suspended" });

    // Trial expiry check
    if (tenant.status === "TRIAL" && tenant.trialEndsAt && new Date() > tenant.trialEndsAt) {
      return res.status(402).json({
        message: "Your 14-day free trial has expired. Please subscribe to continue.",
        code: "TRIAL_EXPIRED",
      });
    }

    // Subscription expiry check (skip billing & auth routes so users can re-subscribe)
    const isExempt = req.path?.startsWith("/auth") || req.baseUrl?.includes("billing") || req.baseUrl?.includes("auth");
    if (!isExempt && tenant.status === "ACTIVE" && tenant.subscriptionEndsAt && new Date() > tenant.subscriptionEndsAt) {
      await Tenant.findByIdAndUpdate(tenant._id, { status: "EXPIRED" });
      return res.status(402).json({
        message: "Your subscription has expired. Please renew to continue.",
        code: "SUBSCRIPTION_EXPIRED",
      });
    }

    req.user = user;
    req.tenant = tenant;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ message: `Role '${req.user.role}' is not authorized` });
  next();
};

// Middleware: enforce monthly sales turnover / invoice limit
exports.checkInvoiceLimit = async (req, res, next) => {
  try {
    const limits = PLAN_LIMITS[req.tenant.plan];
    if (!limits) return next();

    if (limits.maxMonthlySales) {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const agg = await GSTInvoice.aggregate([
        {
          $match: {
            tenantId: req.tenant._id,
            status: { $ne: "CANCELLED" },
            invoiceType: { $nin: ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"] },
            invoiceDate: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]);
      const currentSales = agg[0]?.total || 0;
      if (currentSales >= limits.maxMonthlySales) {
        return res.status(402).json({
          message: `Monthly sales limit of ₹${limits.maxMonthlySales.toLocaleString("en-IN")} reached on ${req.tenant.plan} plan. Upgrade to continue billing.`,
          code: "SALES_LIMIT",
        });
      }
    }

    if (limits.maxInvoices) {
      const count = await GSTInvoice.countDocuments({ tenantId: req.tenant._id, status: { $ne: "CANCELLED" } });
      if (count >= limits.maxInvoices) {
        return res.status(402).json({
          message: `Invoice limit reached (${limits.maxInvoices} invoices on ${req.tenant.plan} plan). Upgrade to create more.`,
          code: "INVOICE_LIMIT",
        });
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};

// Middleware: enforce user count limit
exports.checkUserLimit = async (req, res, next) => {
  try {
    const limits = PLAN_LIMITS[req.tenant.plan];
    if (!limits?.maxUsers) return next();
    const count = await User.countDocuments({ tenantId: req.tenant._id, status: { $ne: "SUSPENDED" } });
    if (count >= limits.maxUsers) {
      return res.status(402).json({
        message: `User limit reached (${limits.maxUsers} users on ${req.tenant.plan} plan). Upgrade to add more.`,
        code: "USER_LIMIT",
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};

exports.superAdmin = (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ message: "Not authenticated" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "SUPER_ADMIN")
      return res.status(403).json({ message: "Super admin access required" });
    req.adminId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};
