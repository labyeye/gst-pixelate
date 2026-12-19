require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");

// Route imports
const authRoutes = require("./routes/auth");
const tenantRoutes = require("./routes/tenant");
const userRoutes = require("./routes/users");
const gstRoutes = require("./routes/gst");
const salesRoutes = require("./routes/sales");
const purchaseRoutes = require("./routes/purchase");
const accountingRoutes = require("./routes/accounting");
const inventoryRoutes = require("./routes/inventory");
const crmRoutes = require("./routes/crm");
const reportsRoutes = require("./routes/reports");
const billingRoutes = require("./routes/billing");
const superAdminRoutes = require("./routes/superAdmin");
const tallyRoutes = require("./routes/tally");
const posRoutes = require("./routes/pos");
const khataRoutes = require("./routes/khata");
const expensesRoutes = require("./routes/expenses");
const securityRoutes = require("./routes/security");

connectDB();

const app = express();

// Security & parsing middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

// Rate limiting
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many auth attempts",
  }),
);
app.use("/api", rateLimit({ windowMs: 60 * 1000, max: 200 }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/tenant", tenantRoutes);
app.use("/api/users", userRoutes);
app.use("/api/gst", gstRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/purchase", purchaseRoutes);
app.use("/api/accounting", accountingRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/crm", crmRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/admin", superAdminRoutes);
app.use("/api/tally", tallyRoutes);
app.use("/api/pos", posRoutes);
app.use("/api/khata", khataRoutes);
app.use("/api/expenses", expensesRoutes);
app.use("/api/security", securityRoutes);

// Health check
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "NestGST API", version: "1.0.0" }),
);

// 404 handler
app.use((_req, res) => res.status(404).json({ message: "Route not found" }));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`NestGST API running on http://localhost:${PORT}`),
);

module.exports = app;
