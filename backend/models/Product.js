const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductCategory",
    },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    description: String,
    unit: { type: String, default: "NOS" },
    hsnCode: String,
    gstRate: { type: Number, default: 18 },
    sellingPrice: { type: Number, required: true },
    purchasePrice: { type: Number, default: 0 },
    mrp: Number,
    priceTiers: {
      wholesale: Number,
      distributor: Number,
    },
    minStock: { type: Number, default: 0 },
    maxStock: Number,
    currentStock: { type: Number, default: 0 },
    trackInventory: { type: Boolean, default: true },
    trackBatch: { type: Boolean, default: false },
    trackSerial: { type: Boolean, default: false },
    shelfLifeAlertDays: { type: Number, default: 30 },
    isQuickTap: { type: Boolean, default: false },
    addons: [
      {
        name: { type: String, required: true },
        price: { type: Number, default: 0 },
      },
    ],
    batches: [
      {
        batchNo: String,
        expiryDate: Date,
        qty: { type: Number, default: 0 },
        mrp: Number,
        purchaseRate: Number,
      },
    ],
    uomConversions: [
      {
        unit: String,
        factor: Number,
      },
    ],
    bom: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        qty: { type: Number, default: 1 },
      },
    ],
    barcode: String,
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

productSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
productSchema.index({ tenantId: 1, name: "text" });

module.exports = mongoose.model("Product", productSchema);
