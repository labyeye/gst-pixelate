const router = require("express").Router();
const Tenant = require("../models/Tenant");
const Branch = require("../models/Branch");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { protect, authorize } = require("../middleware/auth");
const { validateGSTIN } = require("../utils/taxEngine");

// GET /api/tenant/validate-gstin/:gstin
router.get("/validate-gstin/:gstin", protect, (req, res) => {
  const result = validateGSTIN(req.params.gstin);
  res.status(result.valid ? 200 : 400).json(result);
});

// GET /api/tenant/profile
router.get("/profile", protect, async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenant._id);
    const branchCount = await Branch.countDocuments({
      tenantId: tenant._id,
      isActive: true,
    });
    const userCount = await User.countDocuments({
      tenantId: tenant._id,
      status: "ACTIVE",
    });
    res.json({ ...tenant.toObject(), branchCount, userCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/tenant/profile
router.put(
  "/profile",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      const allowed = [
        "companyName",
        "gstin",
        "pan",
        "address",
        "city",
        "state",
        "pincode",
        "mobile",
        "logo",
        "gstType",
        "industryProfile",
        "businessType",
        "upiId",
        "upiName",
        "bankDetails",
        "settings",
      ];
      const updates = {};
      allowed.forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
      });

      if (updates.gstin !== undefined) {
        const clean = String(updates.gstin).trim().toUpperCase();
        if (clean) {
          const check = validateGSTIN(clean);
          if (!check.valid) {
            return res.status(400).json({ message: check.error });
          }
          updates.gstin = clean;
          if (!updates.state && !req.tenant.state) updates.state = check.stateName;
          if (!updates.pan && !req.tenant.pan) updates.pan = check.pan;
        } else {
          updates.gstin = undefined;
        }
      }

      const tenant = await Tenant.findByIdAndUpdate(
        req.tenant._id,
        { $set: updates },
        { new: true },
      );

      await AuditLog.create({
        tenantId: req.tenant._id,
        userId: req.user._id,
        action: "TENANT_PROFILE_UPDATED",
        module: "SETTINGS",
        entityId: tenant._id,
        entityType: "Tenant",
        description: `Updated business profile / billing mode (${tenant.gstType}, ${tenant.industryProfile})`,
        newData: updates,
      });

      res.json(tenant);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// GET /api/tenant/branches
router.get("/branches", protect, async (req, res) => {
  try {
    const branches = await Branch.find({
      tenantId: req.tenant._id,
      isActive: true,
    }).sort({ isDefault: -1, name: 1 });
    res.json(branches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tenant/branches
router.post(
  "/branches",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      const { name, gstin, address, city, state, pincode, mobile, email } =
        req.body;
      if (!name)
        return res.status(400).json({ message: "Branch name required" });
      const branch = await Branch.create({
        tenantId: req.tenant._id,
        name,
        gstin,
        address,
        city,
        state,
        pincode,
        mobile,
        email,
        createdBy: req.user._id,
      });
      res.status(201).json(branch);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// POST /api/tenant/onboarding/complete
router.post("/onboarding/complete", protect, async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.tenant._id,
      { onboardingComplete: true },
      { new: true },
    );
    res.json({ message: "Onboarding complete", tenant });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
