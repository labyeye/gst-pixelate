const mongoose = require("mongoose");

const modifierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, default: 0 },
  },
  { _id: false },
);

const lineItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  description: { type: String, required: true },
  hsnSac: String,
  quantity: { type: Number, required: true },
  unit: { type: String, default: "NOS" },
  rate: { type: Number, required: true },
  mrp: Number,
  discount: { type: Number, default: 0 },
  modifiers: [modifierSchema],
  batchNumber: String,
  expiryDate: Date,
  serialNumber: String,
  taxableAmount: { type: Number, required: true },
  gstRate: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  cess: { type: Number, default: 0 },
  total: { type: Number, required: true },
  sortOrder: { type: Number, default: 0 },
});

const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  mode: { type: String, required: true }, // CASH | BANK | UPI | CHEQUE | KHATA | CARD
  reference: String,
  date: { type: Date, default: Date.now },
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
});

const gstInvoiceSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch" },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    customerName: String,
    invoiceNumber: { type: String, required: true },
    financialYear: String,
    invoiceType: {
      type: String,
      enum: [
        "TAX_INVOICE",
        "BILL_OF_SUPPLY",
        "CASH_MEMO",
        "RECEIPT_VOUCHER",
        "QUOTATION",
        "PROFORMA",
        "CREDIT_NOTE",
        "DEBIT_NOTE",
        "DELIVERY_CHALLAN",
      ],
      default: "TAX_INVOICE",
    },
    taxMode: {
      type: String,
      enum: ["NON_GST", "COMPOSITION", "EXEMPT", "REGULAR", "RCM", "EXPORT_SEZ"],
      default: "REGULAR",
    },
    invoiceDate: { type: Date, required: true },
    dueDate: Date,
    placeOfSupply: { type: String, default: "Counter" },
    reverseCharge: { type: Boolean, default: false },
    rcmTaxAmount: { type: Number, default: 0 },
    challanStockAction: {
      type: String,
      enum: ["NONE", "HOLD", "DEDUCT"],
      default: "NONE",
    },
    originalInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GSTInvoice",
    },
    convertedFromId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GSTInvoice",
    },
    tokenNumber: Number,
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: "ShiftClose" },
    orderMode: {
      type: String,
      enum: ["COUNTER", "DINE_IN", "PARCEL", "AGGREGATOR", "STANDARD"],
      default: "STANDARD",
    },
    tableNumber: String,
    kotStatus: {
      type: String,
      enum: ["NONE", "PENDING", "PREPARING", "READY", "SERVED"],
      default: "NONE",
    },
    eInvoiceNumber: String,
    eInvoiceAckNo: String,
    eInvoice: {
      irn: String,
      ackNo: String,
      ackDate: Date,
      qrCode: String,
      status: {
        type: String,
        enum: ["NOT_APPLICABLE", "PENDING", "GENERATED", "CANCELLED"],
        default: "NOT_APPLICABLE",
      },
      cancelReason: String,
      cancelledAt: Date,
    },
    eWayBillNumber: String,
    eWayBill: {
      ewbNo: String,
      validUpto: Date,
      vehicleNo: String,
      transporterName: String,
      distanceKm: Number,
      status: {
        type: String,
        enum: ["NOT_APPLICABLE", "PENDING", "GENERATED", "CANCELLED"],
        default: "NOT_APPLICABLE",
      },
    },
    exportDetails: {
      lutNumber: String,
      shippingBillNo: String,
      shippingBillDate: Date,
      portCode: String,
      withPaymentOfTax: { type: Boolean, default: false },
    },

    subTotal: { type: Number, required: true },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    cessAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    roundOff: { type: Number, default: 0 },
    tdsRate: { type: Number, default: 0 },
    tdsAmount: { type: Number, default: 0 },
    netPayable: Number,
    amountInWords: String,
    upiQrString: String,
    stockDeducted: { type: Boolean, default: false },
    cancelledAt: Date,
    cancelledReason: String,
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    status: {
      type: String,
      enum: [
        "DRAFT",
        "CONFIRMED",
        "SENT",
        "PAID",
        "PARTIALLY_PAID",
        "OVERDUE",
        "CANCELLED",
      ],
      default: "DRAFT",
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PARTIAL", "PAID", "FAILED"],
      default: "PENDING",
    },
    paidAmount: { type: Number, default: 0 },

    lineItems: [lineItemSchema],
    payments: [paymentSchema],

    notes: String,
    terms: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    tallySync: {
      status: {
        type: String,
        enum: ["PENDING", "SYNCED", "FAILED"],
        default: "PENDING",
      },
      pushedAt: Date,
      error: String,
    },
  },
  { timestamps: true },
);

gstInvoiceSchema.index({ tenantId: 1, invoiceNumber: 1 }, { unique: true });
gstInvoiceSchema.index({ tenantId: 1, invoiceDate: -1 });
gstInvoiceSchema.index({ tenantId: 1, customerId: 1 });
gstInvoiceSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model("GSTInvoice", gstInvoiceSchema);
