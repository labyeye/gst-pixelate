# NestGST — Multi-Tenant SaaS GST ERP

Cloud-based GST ERP platform for Indian businesses. **MERN Stack**.

## Stack

| Layer    | Tech                                                      |
| -------- | --------------------------------------------------------- |
| Frontend | Next.js 15, TypeScript, Tailwind CSS, Shadcn UI, Recharts |
| Backend  | Node.js, Express.js                                       |
| Database | MongoDB + Mongoose                                        |
| Auth     | JWT + Refresh Token Rotation                              |
| Payments | Razorpay                                                  |
| Design   | Neubrutalism                                              |

## Quick Start

### 1. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure environment

```bash
# Backend
cp backend/.env.example backend/.env
# Edit MONGO_URI, JWT_SECRET, etc.

# Frontend
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api" > frontend/.env.local
```

### 3. Start MongoDB

```bash
# Via Docker (recommended)
docker run -d -p 27017:27017 --name nestgst-mongo mongo:7.0

# Or install locally
brew install mongodb-community
brew services start mongodb-community
```

### 4. Seed demo data

```bash
cd backend && npm run seed
```

### 5. Run development servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (port 3000)
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Demo credentials:** `demo@nestgst.com` / `Demo@123`

---

## Architecture

```
nestgst/
├── backend/                  # Express.js API
│   └── src/
│       ├── models/           # Mongoose schemas
│       │   ├── Tenant.js     # Company (multi-tenant root)
│       │   ├── Branch.js     # Branch per company
│       │   ├── User.js       # Users with RBAC roles
│       │   ├── GSTInvoice.js # Tax invoices with line items
│       │   ├── PurchaseBill.js
│       │   ├── SalesOrder.js
│       │   ├── JournalEntry.js
│       │   ├── ChartOfAccount.js
│       │   ├── Product.js
│       │   ├── Customer.js
│       │   ├── Vendor.js
│       │   ├── Lead.js
│       │   └── GSTReturn.js
│       ├── routes/           # Express routers
│       │   ├── auth.js       # Register, Login, OTP, Refresh
│       │   ├── gst.js        # Invoices, GSTR-1, GSTR-3B
│       │   ├── sales.js      # Orders, Customers
│       │   ├── purchase.js   # Bills, Vendors
│       │   ├── accounting.js # Journals, CoA, P&L
│       │   ├── inventory.js  # Products, Stock
│       │   ├── crm.js        # Leads
│       │   ├── reports.js    # Analytics
│       │   ├── billing.js    # Razorpay subscriptions
│       │   └── superAdmin.js # Platform management
│       ├── middleware/
│       │   └── auth.js       # JWT + tenant isolation
│       └── utils/
│           ├── helpers.js    # GST calc, invoice gen
│           └── seed.js       # Demo data
│
└── frontend/                 # Next.js 15 App Router
    └── app/
        ├── (auth)/
        │   ├── login/        # Login page
        │   ├── register/     # Company signup
        │   └── onboarding/   # 5-step onboarding
        ├── (dashboard)/
        │   ├── dashboard/    # Main KPI dashboard
        │   ├── gst/
        │   │   ├── dashboard/ # GST overview
        │   │   ├── invoices/  # Invoice management
        │   │   ├── gstr1/    # GSTR-1 filing
        │   │   ├── gstr3b/   # GSTR-3B filing
        │   │   └── itc/      # ITC ledger
        │   ├── sales/        # Sales orders
        │   ├── purchase/     # Purchase bills + OCR
        │   ├── accounting/   # Journals, P&L, Balance Sheet
        │   ├── inventory/    # Products, stock
        │   ├── crm/          # Leads pipeline
        │   ├── reports/      # Analytics
        │   └── settings/     # Company settings
        └── (superadmin)/
            └── admin/        # Platform owner panel
```

## Multi-Tenant Isolation

Every database query is scoped by `tenantId`. The JWT payload carries `tenantId` which is verified on every request via the `protect` middleware. No query runs without a `tenantId` filter.

## GST Features

- **Tax Invoices** — Auto-calculates CGST/SGST (intra-state) or IGST (inter-state)
- **GSTR-1** — B2B, B2CS aggregation in GST JSON format
- **GSTR-3B** — Section 3.1 and Section 4 computation
- **ITC Tracking** — Auto-tracks ITC from purchase bills
- **E-Invoice Ready** — Fields for IRN, ACK no., e-way bill

## Subscription Plans

| Plan       | Users     | Branches  | Price     |
| ---------- | --------- | --------- | --------- |
| Starter    | 5         | 1         | ₹999/mo   |
| Growth     | 25        | 5         | ₹2,499/mo |
| Enterprise | Unlimited | Unlimited | Custom    |
# gst-pixelate
