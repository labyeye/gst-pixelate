require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Tenant = require("../models/Tenant");
const Branch = require("../models/Branch");
const User = require("../models/User");
const ChartOfAccount = require("../models/ChartOfAccount");
const Customer = require("../models/Customer");
const Vendor = require("../models/Vendor");
const Product = require("../models/Product");
const { DEFAULT_COA } = require("./helpers");

async function seed() {
  await connectDB();
  console.log("🌱 Seeding NestGST database...");

  // Clear existing
  await Promise.all([
    Tenant.deleteMany({}),
    Branch.deleteMany({}),
    User.deleteMany({}),
    ChartOfAccount.deleteMany({}),
    Customer.deleteMany({}),
    Vendor.deleteMany({}),
    Product.deleteMany({}),
  ]);

  // Create demo tenant
  const tenant = await Tenant.create({
    companyName: "Acme Traders Pvt Ltd",
    slug: "acme-traders-demo",
    gstin: "27AABCA1234F1Z1",
    email: "demo@nestgst.com",
    mobile: "9876543210",
    address: "123 Business Park, Andheri East",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400069",
    status: "ACTIVE",
    plan: "GROWTH",
    emailVerified: true,
    mobileVerified: true,
    onboardingComplete: true,
    currentFY: "2025-2026",
    subscriptionEndsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
  });

  const branch = await Branch.create({
    tenantId: tenant._id,
    name: "Head Office",
    isDefault: true,
    city: "Mumbai",
    state: "Maharashtra",
  });

  const owner = await User.create({
    tenantId: tenant._id,
    branchId: branch._id,
    email: "demo@nestgst.com",
    password: "Demo@123",
    name: "Rajesh Kumar",
    role: "COMPANY_OWNER",
    status: "ACTIVE",
  });

  // CoA
  await ChartOfAccount.insertMany(
    DEFAULT_COA.map((a) => ({ ...a, tenantId: tenant._id, isSystem: true })),
  );

  // Customers
  await Customer.insertMany([
    {
      tenantId: tenant._id,
      name: "TCS Limited",
      gstin: "27AAACT2727Q1ZW",
      mobile: "9123456780",
      state: "Maharashtra",
      city: "Mumbai",
    },
    {
      tenantId: tenant._id,
      name: "Infosys Ltd",
      gstin: "29AABCI4799L1Z7",
      mobile: "9234567801",
      state: "Karnataka",
      city: "Bangalore",
    },
    {
      tenantId: tenant._id,
      name: "Wipro Technologies",
      gstin: "29AAACW4982F1Z1",
      mobile: "9345678012",
      state: "Karnataka",
      city: "Bangalore",
    },
    {
      tenantId: tenant._id,
      name: "HCL Technologies",
      gstin: "09AAACH2526D1ZD",
      mobile: "9456780123",
      state: "Uttar Pradesh",
      city: "Noida",
    },
    {
      tenantId: tenant._id,
      name: "Sharma Enterprises",
      mobile: "9567801234",
      city: "Delhi",
      state: "Delhi",
    },
  ]);

  // Vendors
  await Vendor.insertMany([
    {
      tenantId: tenant._id,
      name: "ABC Supplies Pvt Ltd",
      gstin: "27AABCA5678G1Z2",
      mobile: "8901234567",
      state: "Maharashtra",
    },
    {
      tenantId: tenant._id,
      name: "TechCorp India",
      gstin: "29AABCT9012H1Z3",
      mobile: "8012345678",
      state: "Karnataka",
    },
    {
      tenantId: tenant._id,
      name: "Raw Materials Co.",
      gstin: "19AABCR3456I1Z4",
      mobile: "7123456789",
      state: "West Bengal",
    },
  ]);

  // Products
  await Product.insertMany([
    {
      tenantId: tenant._id,
      sku: "PROD-001",
      name: "Laptop HP EliteBook",
      hsnCode: "8471",
      gstRate: 18,
      sellingPrice: 85000,
      purchasePrice: 72000,
      unit: "NOS",
      minStock: 5,
      currentStock: 15,
    },
    {
      tenantId: tenant._id,
      sku: "PROD-002",
      name: "Office Chair Ergonomic",
      hsnCode: "9401",
      gstRate: 18,
      sellingPrice: 12500,
      purchasePrice: 9500,
      unit: "NOS",
      minStock: 5,
      currentStock: 2,
    },
    {
      tenantId: tenant._id,
      sku: "PROD-003",
      name: "A4 Copy Paper (Ream)",
      hsnCode: "4802",
      gstRate: 12,
      sellingPrice: 450,
      purchasePrice: 320,
      unit: "REAM",
      minStock: 50,
      currentStock: 250,
    },
    {
      tenantId: tenant._id,
      sku: "PROD-004",
      name: "Wireless Mouse",
      hsnCode: "8471",
      gstRate: 18,
      sellingPrice: 1200,
      purchasePrice: 800,
      unit: "NOS",
      minStock: 10,
      currentStock: 45,
    },
    {
      tenantId: tenant._id,
      sku: "PROD-005",
      name: "Desk Lamp LED",
      hsnCode: "9405",
      gstRate: 12,
      sellingPrice: 1800,
      purchasePrice: 1200,
      unit: "NOS",
      minStock: 8,
      currentStock: 0,
    },
  ]);

  console.log("✅ Seed complete!");
  console.log("📧 Demo Login: demo@nestgst.com");
  console.log("🔑 Password: Demo@123");
  await mongoose.disconnect();
}

seed().catch(console.error);
