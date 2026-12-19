const router = require("express").Router();
const crypto = require("crypto");
const Tenant = require("../models/Tenant");
const GSTInvoice = require("../models/GSTInvoice");
const { protect } = require("../middleware/auth");

const PLANS = {
  MICRO_1L: {
    name: "Micro (Up to ₹1 Lakh Sales)",
    price: 299,
    gstPercent: 18,
    totalWithGst: +(299 * 1.18).toFixed(2),
    yearlyPrice: 2990,
    maxMonthlySales: 100000,
    maxUsers: 2,
    maxBranches: 1,
    maxInvoices: null,
  },
  GROWTH_5L: {
    name: "Growth (Up to ₹5 Lakh Sales)",
    price: 499,
    gstPercent: 18,
    totalWithGst: +(499 * 1.18).toFixed(2),
    yearlyPrice: 4990,
    maxMonthlySales: 500000,
    maxUsers: 5,
    maxBranches: 2,
    maxInvoices: null,
  },
  SCALE_10L: {
    name: "Scale (Up to ₹10 Lakh Sales)",
    price: 799,
    gstPercent: 18,
    totalWithGst: +(799 * 1.18).toFixed(2),
    yearlyPrice: 7990,
    maxMonthlySales: 1000000,
    maxUsers: 15,
    maxBranches: 5,
    maxInvoices: null,
  },
  UNLIMITED: {
    name: "Unlimited (No Sales Limit)",
    price: 1999,
    gstPercent: 18,
    totalWithGst: +(1999 * 1.18).toFixed(2),
    yearlyPrice: 19990,
    maxMonthlySales: null,
    maxUsers: null,
    maxBranches: null,
    maxInvoices: null,
  },
  STARTER: { name: "Micro (Up to ₹1 Lakh Sales)", price: 299, gstPercent: 18, totalWithGst: 352.82, yearlyPrice: 2990, maxMonthlySales: 100000, maxUsers: 2, maxBranches: 1, maxInvoices: null },
  GROWTH: { name: "Growth (Up to ₹5 Lakh Sales)", price: 499, gstPercent: 18, totalWithGst: 588.82, yearlyPrice: 4990, maxMonthlySales: 500000, maxUsers: 5, maxBranches: 2, maxInvoices: null },
  ENTERPRISE: { name: "Unlimited (No Sales Limit)", price: 1999, gstPercent: 18, totalWithGst: 2358.82, yearlyPrice: 19990, maxMonthlySales: null, maxUsers: null, maxBranches: null, maxInvoices: null },
};

exports.PLANS = PLANS;

router.get("/plans", (_req, res) => res.json(PLANS));

router.get("/current", protect, async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenant._id).select("plan status trialEndsAt subscriptionEndsAt");
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const salesAgg = await GSTInvoice.aggregate([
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
    res.json({
      ...tenant.toObject(),
      planDetails: PLANS[tenant.plan] || PLANS.MICRO_1L,
      monthSales: +(salesAgg[0]?.total || 0).toFixed(2),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/billing/create-order — create Razorpay order (+18% GST)
router.post("/create-order", protect, async (req, res) => {
  try {
    const { plan, isYearly } = req.body;
    const planDetails = PLANS[plan];
    if (!planDetails?.price) return res.status(400).json({ message: "Invalid plan" });

    const basePrice = isYearly ? planDetails.yearlyPrice : planDetails.price;
    const amount = Math.round(basePrice * 1.18 * 100); // paise including 18% GST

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
