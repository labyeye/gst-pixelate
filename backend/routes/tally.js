const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const tally = require("../services/tallyService");
const Tenant = require("../models/Tenant");
const GSTInvoice = require("../models/GSTInvoice");
const PurchaseBill = require("../models/PurchaseBill");
const Customer = require("../models/Customer");

/** Pull this tenant's Tally config from their Tenant doc */
const getTallyCfg = (tenant) => ({
  host: tenant.tally?.host || "http://localhost",
  port: tenant.tally?.port || 9000,
  companyName: tenant.tally?.companyName || tenant.companyName,
});

// ─── Config ────────────────────────────────────────────────────────────────

// GET /api/tally/config — get this tenant's saved Tally config (host/port/company)
router.get("/config", protect, (req, res) => {
  const cfg = req.tenant.tally || {};
  res.json({
    enabled: cfg.enabled || false,
    host: cfg.host || "http://localhost",
    port: cfg.port || 9000,
    companyName: cfg.companyName || "",
    lastSyncAt: cfg.lastSyncAt || null,
    lastPingAt: cfg.lastPingAt || null,
    lastPingOk: cfg.lastPingOk || false,
  });
});

// PUT /api/tally/config — each client saves their own Tally host/port/company
// This is how "every client connects using their own details" works.
router.put(
  "/config",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      const { host, port, companyName, enabled } = req.body;
      const update = {};
      if (host !== undefined) update["tally.host"] = host.trim();
      if (port !== undefined) update["tally.port"] = Number(port);
      if (companyName !== undefined)
        update["tally.companyName"] = companyName.trim();
      if (enabled !== undefined) update["tally.enabled"] = Boolean(enabled);

      const updated = await Tenant.findByIdAndUpdate(
        req.tenant._id,
        { $set: update },
        { new: true },
      );
      res.json({ message: "Tally config saved", tally: updated.tally });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// ─── Connection ────────────────────────────────────────────────────────────

// GET /api/tally/ping — test THIS tenant's Tally server
router.get("/ping", protect, async (req, res) => {
  try {
    const cfg = getTallyCfg(req.tenant);
    const result = await tally.pingTally(cfg);

    // persist ping result on tenant record
    await Tenant.findByIdAndUpdate(req.tenant._id, {
      $set: {
        "tally.lastPingAt": new Date(),
        "tally.lastPingOk": result.connected,
      },
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message });
  }
});

// GET /api/tally/companies — list companies on THIS tenant's Tally
router.get("/companies", protect, async (req, res) => {
  try {
    const xml = await tally.getCompanies(getTallyCfg(req.tenant));
    res.json({ raw: xml });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tally/ledgers — pull ledgers from THIS tenant's Tally
router.get("/ledgers", protect, async (req, res) => {
  try {
    const xml = await tally.getLedgers(getTallyCfg(req.tenant));
    res.json({ raw: xml });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tally/vouchers?from=&to= — pull vouchers from THIS tenant's Tally
router.get("/vouchers", protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to)
      return res.status(400).json({ message: "from and to dates required" });
    const xml = await tally.getVouchers(from, to, getTallyCfg(req.tenant));
    res.json({ raw: xml });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── Push / Pull ───────────────────────────────────────────────────────────

// POST /api/tally/push-invoices — push THIS tenant's invoices → their Tally
router.post(
  "/push-invoices",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      if (!req.tenant.tally?.enabled) {
        return res.status(400).json({
          message: "Tally integration not enabled. Configure it first.",
        });
      }
      const cfg = getTallyCfg(req.tenant);
      const { invoiceIds } = req.body;

      const filter = { tenantId: req.tenant._id, status: { $ne: "CANCELLED" } };
      if (invoiceIds?.length) filter._id = { $in: invoiceIds };

      const invoices = await GSTInvoice.find(filter)
        .populate("customerId", "name gstin")
        .limit(100);
      if (!invoices.length)
        return res.status(404).json({ message: "No invoices found to push" });

      const result = await tally.pushInvoicesToTally(
        invoices,
        req.tenant.companyName,
        cfg,
      );

      await GSTInvoice.updateMany(
        { _id: { $in: invoices.map((i) => i._id) } },
        {
          $set: {
            "tallySync.pushedAt": new Date(),
            "tallySync.status": "SYNCED",
          },
        },
      );
      await Tenant.findByIdAndUpdate(req.tenant._id, {
        $set: { "tally.lastSyncAt": new Date() },
      });

      res.json({
        pushed: invoices.length,
        tallyResponse: result?.slice(0, 500),
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// POST /api/tally/push-purchase-bills — push purchase bills → Tally as Purchase Vouchers
router.post(
  "/push-purchase-bills",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      if (!req.tenant.tally?.enabled) {
        return res.status(400).json({
          message: "Tally integration not enabled. Configure it first.",
        });
      }
      const cfg = getTallyCfg(req.tenant);
      const { billIds } = req.body;

      const filter = { tenantId: req.tenant._id };
      if (billIds?.length) filter._id = { $in: billIds };

      const bills = await PurchaseBill.find(filter)
        .populate("vendorId", "name gstin")
        .limit(100);
      if (!bills.length)
        return res
          .status(404)
          .json({ message: "No purchase bills found to push" });

      const result = await tally.pushPurchaseBillsToTally(
        bills,
        req.tenant.companyName,
        cfg,
      );

      await Tenant.findByIdAndUpdate(req.tenant._id, {
        $set: { "tally.lastSyncAt": new Date() },
      });

      res.json({ pushed: bills.length, tallyResponse: result?.slice(0, 500) });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// POST /api/tally/sync-customers — create THIS tenant's customers as Tally ledgers
router.post(
  "/sync-customers",
  protect,
  authorize("COMPANY_OWNER", "ADMIN"),
  async (req, res) => {
    try {
      if (!req.tenant.tally?.enabled) {
        return res.status(400).json({
          message: "Tally integration not enabled. Configure it first.",
        });
      }
      const cfg = getTallyCfg(req.tenant);
      const customers = await Customer.find({
        tenantId: req.tenant._id,
        isActive: true,
      }).limit(50);
      const results = [];
      for (const c of customers) {
        try {
          await tally.createLedger(c.name, "Sundry Debtors", c.gstin, cfg);
          results.push({ name: c.name, status: "ok" });
        } catch (e) {
          results.push({ name: c.name, status: "error", error: e.message });
        }
      }
      res.json({
        synced: results.filter((r) => r.status === "ok").length,
        results,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  },
);

// ─── Status ────────────────────────────────────────────────────────────────

// GET /api/tally/sync-status — invoice sync stats + live connection check for THIS tenant
router.get("/sync-status", protect, async (req, res) => {
  try {
    const cfg = getTallyCfg(req.tenant);
    const [[total, synced, unsynced], ping] = await Promise.all([
      Promise.all([
        GSTInvoice.countDocuments({
          tenantId: req.tenant._id,
          status: { $ne: "CANCELLED" },
        }),
        GSTInvoice.countDocuments({
          tenantId: req.tenant._id,
          "tallySync.status": "SYNCED",
        }),
        GSTInvoice.countDocuments({
          tenantId: req.tenant._id,
          status: { $ne: "CANCELLED" },
          "tallySync.status": { $ne: "SYNCED" },
        }),
      ]),
      tally.pingTally(cfg),
    ]);

    res.json({
      total,
      synced,
      unsynced,
      tallyConnected: ping.connected,
      tallyHost: cfg.host + ":" + cfg.port,
      tallyCompany: cfg.companyName,
      lastSyncAt: req.tenant.tally?.lastSyncAt || null,
      configSaved: req.tenant.tally?.enabled || false,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
