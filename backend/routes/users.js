const router = require("express").Router();
const User = require("../models/User");
const { protect, authorize, checkUserLimit } = require("../middleware/auth");
const { sendInviteEmail } = require("../services/emailService");

// GET /api/users
router.get("/", protect, authorize("COMPANY_OWNER", "ADMIN"), async (req, res) => {
  try {
    const users = await User.find({ tenantId: req.tenant._id })
      .select("-password -refreshTokens")
      .populate("branchId", "name")
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/invite
router.post("/invite", protect, authorize("COMPANY_OWNER", "ADMIN"), checkUserLimit, async (req, res) => {
  try {
    const { name, email, role, branchId } = req.body;
    if (!name || !email || !role)
      return res.status(400).json({ message: "Name, email and role required" });

    const exists = await User.findOne({ tenantId: req.tenant._id, email: email.toLowerCase() });
    if (exists)
      return res.status(409).json({ message: "User already exists in this workspace" });

    const tempPassword = Math.random().toString(36).slice(-10) + "A1!";
    const user = await User.create({
      tenantId: req.tenant._id,
      branchId: branchId || null,
      email: email.toLowerCase(),
      password: tempPassword,
      name,
      role,
      status: "INVITED",
      createdBy: req.user._id,
    });

    sendInviteEmail(email, name, req.tenant.companyName, tempPassword, role).catch(console.error);

    res.status(201).json({ message: "User invited successfully", userId: user._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/users/:id
router.put("/:id", protect, authorize("COMPANY_OWNER", "ADMIN"), async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { name: req.body.name, role: req.body.role, branchId: req.body.branchId, status: req.body.status },
      { new: true },
    ).select("-password -refreshTokens");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/users/:id (deactivate only — never hard delete)
router.delete("/:id", protect, authorize("COMPANY_OWNER", "ADMIN"), async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: "Cannot deactivate your own account" });
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { status: "SUSPENDED" },
      { new: true },
    ).select("-password -refreshTokens");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deactivated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
