const router = require("express").Router();
const Lead = require("../models/Lead");
const Customer = require("../models/Customer");
const { protect } = require("../middleware/auth");

router.get("/leads", protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { tenantId: req.tenant._id };
    if (status) filter.status = status;
    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate("assignedTo", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(+limit),
      Lead.countDocuments(filter),
    ]);
    res.json({ leads, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/leads", protect, async (req, res) => {
  try {
    const lead = await Lead.create({
      ...req.body,
      tenantId: req.tenant._id,
      createdBy: req.user._id,
    });
    res.status(201).json(lead);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/leads/:id", protect, async (req, res) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      req.body,
      { new: true },
    );
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
