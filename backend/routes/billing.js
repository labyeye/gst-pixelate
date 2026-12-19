const router = require("express").Router();
const crypto = require("crypto");
const Tenant = require("../models/Tenant");
const { protect } = require("../middleware/auth");

const PLANS = {
  STARTER: { name: "Starter", price: 999, yearlyPrice: 9990, maxUsers: 5, maxBranches: 1, maxInvoices: 1000 },
  GROWTH: { name: "Growth", price: 2499, yearlyPrice: 24990, maxUsers: 25, maxBranches: 5, maxInvoices: null },
  ENTERPRISE: { name: "Enterprise", price: null, yearlyPrice: null, maxUsers: null, maxBranches: null, maxInvoices: null },
};

exports.PLANS = PLANS;

router.get("/plans", (_req, res) => res.json(PLANS));

router.get("/current", protect, async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenant._id).select("plan status trialEndsAt subscriptionEndsAt");
    res.json({ ...tenant.toObject(), planDetails: PLANS[tenant.plan] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/billing/create-order — create Razorpay order
router.post("/create-order", protect, async (req, res) => {
  try {
    const { plan, isYearly } = req.body;
    const planDetails = PLANS[plan];
    if (!planDetails?.price) return res.status(400).json({ message: "Invalid plan" });

    const amount = (isYearly ? planDetails.yearlyPrice : planDetails.price) * 100; // paise

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      // Dev mode: return a fake order so frontend can still be tested
      return res.json({ orderId: `order_dev_${Date.now()}`, amount, currency: "INR", keyId: "rzp_test_placeholder" });
    }

    const Razorpay = require("razorpay");
    const rz = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const order = await rz.orders.create({
      amount,
      currency: "INR",
      receipt: `nestgst_${req.tenant._id}_${Date.now()}`,
      notes: { tenantId: req.tenant._id.toString(), plan, isYearly: String(isYearly) },
    });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/billing/verify-payment — verify Razorpay signature and activate plan
router.post("/verify-payment", protect, async (req, res) => {
  try {
    const { plan, isYearly, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    // Verify signature when Razorpay is configured
    if (process.env.RAZORPAY_KEY_SECRET && razorpayOrderId && razorpaySignature) {
      const expected = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
      if (expected !== razorpaySignature)
        return res.status(400).json({ message: "Payment verification failed — invalid signature" });
    }

    const months = isYearly ? 12 : 1;
    const subscriptionEndsAt = new Date();
    subscriptionEndsAt.setMonth(subscriptionEndsAt.getMonth() + months);

    await Tenant.findByIdAndUpdate(req.tenant._id, { plan, status: "ACTIVE", subscriptionEndsAt });

    res.json({ message: "Subscription activated", plan, subscriptionEndsAt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
