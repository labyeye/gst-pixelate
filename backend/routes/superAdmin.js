const router = require("express").Router();
const Tenant = require("../models/Tenant");
const User = require("../models/User");
const GSTInvoice = require("../models/GSTInvoice");
const { superAdmin } = require("../middleware/auth");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// POST /api/admin/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (
      email !== process.env.ADMIN_EMAIL ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      return res
        .status(401)
        .json({ message: "Invalid super admin credentials" });
    }
    const token = jwt.sign(
      { id: "super_admin", role: "SUPER_ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );
    res.json({ token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/analytics
router.get("/analytics", superAdmin, async (req, res) => {
  try {
    const [
      totalTenants,
      activeTenants,
      trialTenants,
      suspendedTenants,
      planDistribution,
      recentSignups,
    ] = await Promise.all([
      Tenant.countDocuments(),
      Tenant.countDocuments({ status: "ACTIVE" }),
      Tenant.countDocuments({ status: "TRIAL" }),
      Tenant.countDocuments({ status: "SUSPENDED" }),
      Tenant.aggregate([{ $group: { _id: "$plan", count: { $sum: 1 } } }]),
      Tenant.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .select("companyName gstin email plan status createdAt"),
    ]);

    res.json({
      totalTenants,
      activeTenants,
      trialTenants,
      suspendedTenants,
      planDistribution,
      recentSignups,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/tenants
router.get("/tenants", superAdmin, async (req, res) => {
  try {
    const { status, plan, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (plan) filter.plan = plan;
    if (q)
      filter.$or = [
        { companyName: new RegExp(q, "i") },
        { gstin: new RegExp(q, "i") },
        { email: new RegExp(q, "i") },
      ];

    const [tenants, total] = await Promise.all([
      Tenant.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      Tenant.countDocuments(filter),
    ]);
    res.json({ tenants, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/tenants/:id
router.get("/tenants/:id", superAdmin, async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id);
    if (!tenant) return res.status(404).json({ message: "Tenant not found" });
    const userCount = await User.countDocuments({ tenantId: tenant._id });
    const invoiceCount = await GSTInvoice.countDocuments({
      tenantId: tenant._id,
    });
    res.json({ ...tenant.toObject(), userCount, invoiceCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/tenants/:id/suspend
router.post("/tenants/:id/suspend", superAdmin, async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { status: "SUSPENDED" },
      { new: true },
    );
    if (!tenant) return res.status(404).json({ message: "Tenant not found" });
    res.json({ message: "Tenant suspended", tenant });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/tenants/:id/activate
router.post("/tenants/:id/activate", superAdmin, async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { status: "ACTIVE" },
      { new: true },
    );
    if (!tenant) return res.status(404).json({ message: "Tenant not found" });
    res.json({ message: "Tenant activated", tenant });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
