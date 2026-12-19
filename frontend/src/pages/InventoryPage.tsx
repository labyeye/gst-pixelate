import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { inventoryAPI } from "@/services/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Package,
  Search,
  Plus,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  SlidersHorizontal,
  X,
  Trash2,
  Tag,
  Warehouse,
  BarChart2,
  RefreshCw,
  TrendingDown,
  IndianRupee,
  Edit2,
  ChevronDown,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  _id: string;
  sku: string;
  name: string;
  hsnCode?: string;
  barcode?: string;
  gstRate: number;
  sellingPrice: number;
  purchasePrice: number;
  currentStock: number;
  minStock: number;
  maxStock?: number;
  unit: string;
  isActive: boolean;
  categoryId?: { _id: string; name: string };
  description?: string;
}

interface Category {
  _id: string;
  name: string;
  description?: string;
  parentId?: { _id: string; name: string };
}

interface Godown {
  _id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  isDefault: boolean;
}

interface Movement {
  _id: string;
  type: string;
  qty: number;
  rate: number;
  value: number;
  refNumber?: string;
  party?: string;
  stockBefore: number;
  stockAfter: number;
  notes?: string;
  createdAt: string;
  productId?: { name: string; sku: string; unit: string };
  godownId?: { name: string };
}

interface ValuationRow {
  _id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  purchasePrice: number;
  sellingPrice: number;
  stockValue: number;
  mrpValue: number;
  hsnCode?: string;
  gstRate: number;
}

interface Summary {
  totalProducts: number;
  lowStockCount: number;
  outOfStock: number;
  totalStockValue: number;
  totalStockItems: number;
}

type Tab =
  | "products"
  | "categories"
  | "godowns"
  | "ledger"
  | "valuation"
  | "low-stock"
  | "transfer";

const GST_RATES = [0, 3, 5, 12, 18, 28];
const UNITS = [
  "NOS",
  "CUP",
  "PLATE",
  "GRAM",
  "KG",
  "ML",
  "LTR",
  "MTR",
  "BOX",
  "PCS",
  "SET",
  "REAM",
  "PAIR",
  "BAG",
  "PKT",
];

const MOVEMENT_COLORS: Record<string, string> = {
  INWARD_PURCHASE: "border-2",
  INWARD_GRN: "border-2",
  INWARD_RETURN: "border-2",
  INWARD_TRANSFER: "border-2",
  OPENING: "bg-purple-100 text-purple-800 border-purple-300",
  OUTWARD_SALE: "border-2",
  OUTWARD_CHALLAN: "border-2",
  OUTWARD_RETURN: "border-2",
  OUTWARD_TRANSFER: "border-2",
  ADJUSTMENT_ADD: "border-2",
  ADJUSTMENT_SUB: "border-2",
};

const isInward = (type: string) =>
  [
    "INWARD_PURCHASE",
    "INWARD_GRN",
    "INWARD_RETURN",
    "INWARD_TRANSFER",
    "OPENING",
    "ADJUSTMENT_ADD",
  ].includes(type);

const emptyProduct = {
  sku: "",
  name: "",
  description: "",
  hsnCode: "",
  barcode: "",
  gstRate: 18,
  sellingPrice: 0,
  purchasePrice: 0,
  unit: "NOS",
  minStock: 0,
  maxStock: 0,
  openingStock: 0,
  openingRate: 0,
  categoryId: "",
};

const emptyCategory = { name: "", description: "", parentId: "" };
const emptyGodown = { name: "", address: "", city: "", state: "", pincode: "" };

// ─── Component ────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const [tab, setTab] = useState<Tab>("products");

  // Summary
  const [summary, setSummary] = useState<Summary | null>(null);

  // Products tab
  const [products, setProducts] = useState<Product[]>([]);
  const [prodLoading, setProdLoading] = useState(true);
  const [prodSearch, setProdSearch] = useState("");
  const [prodTotal, setProdTotal] = useState(0);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [prodSaving, setProdSaving] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState(0);
  const [adjustReason, setAdjustReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  // Categories tab
  const [categories, setCategories] = useState<Category[]>([]);
  const [catLoading, setCatLoading] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [catForm, setCatForm] = useState(emptyCategory);
  const [catSaving, setCatSaving] = useState(false);

  // Godowns tab
  const [godowns, setGodowns] = useState<Godown[]>([]);
  const [gdLoading, setGdLoading] = useState(false);
  const [showAddGd, setShowAddGd] = useState(false);
  const [gdForm, setGdForm] = useState(emptyGodown);
  const [gdSaving, setGdSaving] = useState(false);

  // Stock Ledger tab
  const [ledgerProduct, setLedgerProduct] = useState<Product | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerMovements, setLedgerMovements] = useState<Movement[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Movements tab (all)
  const [movements, setMovements] = useState<Movement[]>([]);
  const [movLoading, setMovLoading] = useState(false);
  const [movTotal, setMovTotal] = useState(0);

  // Valuation tab
  const [valuation, setValuation] = useState<{
    rows: ValuationRow[];
    totalStockValue: number;
    totalMrpValue: number;
    count: number;
  } | null>(null);
  const [valLoading, setValLoading] = useState(false);

  // Low Stock tab
  const [lowStock, setLowStock] = useState<Product[]>([]);

  // Transfer tab
  const [transferForm, setTransferForm] = useState({
    productId: "",
    fromGodownId: "",
    toGodownId: "",
    qty: 1,
    notes: "",
  });
  const [transferring, setTransferring] = useState(false);

  // ─── Fetch helpers ───────────────────────────────────────────────────────────

  const fetchSummary = () =>
    inventoryAPI
      .summary()
      .then((r: any) => setSummary(r.data))
      .catch(() => {});

  const fetchProducts = useCallback((q = "") => {
    setProdLoading(true);
    inventoryAPI
      .products({ q, limit: 100 })
      .then((r: any) => {
        setProducts(r.data.products);
        setProdTotal(r.data.total);
      })
      .catch(console.error)
      .finally(() => setProdLoading(false));
  }, []);

  const fetchCategories = () => {
    setCatLoading(true);
    inventoryAPI
      .categories()
      .then((r: any) => setCategories(r.data))
      .catch(console.error)
      .finally(() => setCatLoading(false));
  };

  const fetchGodowns = () => {
    setGdLoading(true);
    inventoryAPI
      .godowns()
      .then((r: any) => setGodowns(r.data))
      .catch(console.error)
      .finally(() => setGdLoading(false));
  };

  const fetchMovements = () => {
    setMovLoading(true);
    inventoryAPI
      .movements({ limit: 100 })
      .then((r: any) => {
        setMovements(r.data.movements);
        setMovTotal(r.data.total);
      })
      .catch(console.error)
      .finally(() => setMovLoading(false));
  };

  const fetchValuation = () => {
    setValLoading(true);
    inventoryAPI
      .valuation()
      .then((r: any) => setValuation(r.data))
      .catch(console.error)
      .finally(() => setValLoading(false));
  };

  const fetchLowStock = () =>
    inventoryAPI
      .lowStock()
      .then((r: any) => setLowStock(r.data))
      .catch(console.error);

  useEffect(() => {
    fetchSummary();
    fetchProducts();
    fetchLowStock();
  }, []);

  useEffect(() => {
    if (tab === "categories") fetchCategories();
    if (tab === "godowns") fetchGodowns();
    if (tab === "valuation") fetchValuation();
    if (tab === "low-stock") fetchLowStock();
    if (tab === "ledger") fetchProducts();
  }, [tab]);

  useEffect(() => {
    fetchProducts(prodSearch);
  }, [prodSearch]);

  // ─── Product CRUD ────────────────────────────────────────────────────────────

  const openAddProduct = () => {
    setEditProduct(null);
    setProductForm(emptyProduct);
    setShowAddProduct(true);
  };

  const openEditProduct = (p: Product) => {
    setEditProduct(p);
    setProductForm({
      sku: p.sku,
      name: p.name,
      description: p.description || "",
      hsnCode: p.hsnCode || "",
      barcode: p.barcode || "",
      gstRate: p.gstRate,
      sellingPrice: p.sellingPrice,
      purchasePrice: p.purchasePrice,
      unit: p.unit,
      minStock: p.minStock,
      maxStock: p.maxStock || 0,
      openingStock: 0,
      openingRate: 0,
      categoryId: (p.categoryId as any)?._id || p.categoryId || "",
    });
    setShowAddProduct(true);
  };

  const handleSaveProduct = async () => {
    if (!productForm.name.trim()) return toast.error("Product name required");
    if (!productForm.sku.trim()) return toast.error("SKU required");
    setProdSaving(true);
    try {
      if (editProduct) {
        await inventoryAPI.updateProduct(editProduct._id, productForm);
        toast.success("Product updated");
      } else {
        await inventoryAPI.createProduct(productForm);
        toast.success("Product added");
      }
      setShowAddProduct(false);
      fetchProducts(prodSearch);
      fetchSummary();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setProdSaving(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustTarget || adjustQty === 0)
      return toast.error("Enter adjustment quantity");
    setAdjusting(true);
    try {
      await inventoryAPI.adjustStock(
        adjustTarget._id,
        adjustQty,
        adjustReason || "Manual adjustment",
      );
      toast.success(
        `Stock adjusted by ${adjustQty > 0 ? "+" : ""}${adjustQty} ${adjustTarget.unit}`,
      );
      setAdjustTarget(null);
      setAdjustQty(0);
      setAdjustReason("");
      fetchProducts(prodSearch);
      fetchSummary();
      fetchLowStock();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setAdjusting(false);
    }
  };

  // ─── Category CRUD ───────────────────────────────────────────────────────────

  const handleSaveCat = async () => {
    if (!catForm.name.trim()) return toast.error("Category name required");
    setCatSaving(true);
    try {
      await inventoryAPI.createCategory({
        ...catForm,
        parentId: catForm.parentId || undefined,
      });
      toast.success("Category created");
      setShowAddCat(false);
      setCatForm(emptyCategory);
      fetchCategories();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCat = async (id: string) => {
    try {
      await inventoryAPI.deleteCategory(id);
      toast.success("Category removed");
      fetchCategories();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    }
  };

  // ─── Godown CRUD ─────────────────────────────────────────────────────────────

  const handleSaveGd = async () => {
    if (!gdForm.name.trim()) return toast.error("Godown name required");
    setGdSaving(true);
    try {
      await inventoryAPI.createGodown(gdForm);
      toast.success("Godown created");
      setShowAddGd(false);
      setGdForm(emptyGodown);
      fetchGodowns();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setGdSaving(false);
    }
  };

  // ─── Stock Ledger ────────────────────────────────────────────────────────────

  const loadLedger = async (p: Product) => {
    setLedgerProduct(p);
    setLedgerLoading(true);
    try {
      const r: any = await inventoryAPI.stockLedger(p._id);
      setLedgerMovements(r.data.movements);
    } catch {
      toast.error("Failed to load ledger");
    } finally {
      setLedgerLoading(false);
    }
  };

  // ─── Stock Transfer ──────────────────────────────────────────────────────────

  const handleTransfer = async () => {
    if (!transferForm.productId) return toast.error("Select a product");
    if (transferForm.qty <= 0) return toast.error("Qty must be > 0");
    setTransferring(true);
    try {
      await inventoryAPI.stockTransfer({
        productId: transferForm.productId,
        fromGodownId: transferForm.fromGodownId || undefined,
        toGodownId: transferForm.toGodownId || undefined,
        qty: transferForm.qty,
        notes: transferForm.notes,
      });
      toast.success("Stock transfer recorded");
      setTransferForm({
        productId: "",
        fromGodownId: "",
        toGodownId: "",
        qty: 1,
        notes: "",
      });
      fetchProducts(prodSearch);
      fetchSummary();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setTransferring(false);
    }
  };

  // ─── Tab labels ──────────────────────────────────────────────────────────────

  const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: "products", label: `Products (${prodTotal})`, icon: Package },
    { key: "categories", label: "Categories", icon: Tag },
    { key: "godowns", label: "Godowns", icon: Warehouse },
    { key: "ledger", label: "Stock Ledger", icon: BarChart2 },
    { key: "valuation", label: "Valuation", icon: IndianRupee },
    {
      key: "low-stock",
      label: `Low Stock${lowStock.length ? ` (${lowStock.length})` : ""}`,
      icon: AlertTriangle,
    },
    { key: "transfer", label: "Transfer", icon: RefreshCw },
  ];

  const stockColor = (p: Product) => {
    if (p.currentStock === 0) return "border-2";
    if (p.currentStock <= p.minStock) return "border-2";
    return "border-2";
  };

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <AppLayout title="Inventory">
      <div className="space-y-4">
        {/* Summary bar */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              {
                label: "Products",
                value: summary.totalProducts,
                color: "bg-[#024BAB]",
              },
              {
                label: "Stock Items",
                value: summary.totalStockItems.toLocaleString("en-IN"),
                color: "bg-purple-500",
              },
              {
                label: "Stock Value",
                value: formatCurrency(summary.totalStockValue),
                color: "bg-green-600",
              },
              {
                label: "Low Stock",
                value: summary.lowStockCount,
                color: "bg-amber-500",
              },
              {
                label: "Out of Stock",
                value: summary.outOfStock,
                color: "bg-red-500",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="border-2 p-3 flex items-center gap-3"
              >
                <div
                  className={`w-2 h-10 ${s.color} border border-black shrink-0`}
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </p>
                  <p className="font-display font-bold text-lg">{s.value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab bar */}
        <div className="flex flex-wrap gap-1 border-2 border-black bg-white overflow-hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                tab === t.key
                  ? "bg-[#024BAB] text-white"
                  : "text-black hover:bg-[#EFF5FF]"
              }`}
            >
              <t.icon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.label}</span>
              <span className="sm:hidden">
                {t.key === "low-stock" ? "Low" : t.label.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>

        {/* ── PRODUCTS TAB ── */}
        {tab === "products" && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-full sm:w-80">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Name, SKU, HSN, barcode..."
                  className="flex-1 text-sm outline-none bg-transparent"
                />
              </div>
              <button
                onClick={openAddProduct}
                className="border-2 bg-[#024BAB] text-white px-3 py-2 text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>

            <div className="border-2 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-black bg-[#EFF5FF]">
                      {[
                        "SKU",
                        "Product",
                        "Category",
                        "HSN",
                        "GST",
                        "Buy ₹",
                        "Sell ₹",
                        "Stock",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider border-r border-black/10 last:border-r-0"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {prodLoading ? (
                      [...Array(6)].map((_, i) => (
                        <tr key={i} className="border-b border-black/10">
                          {[...Array(9)].map((__, j) => (
                            <td key={j} className="px-3 py-3">
                              <div className="h-4 bg-gray-100 rounded animate-pulse" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : products.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                          <p className="font-semibold">No products found</p>
                        </td>
                      </tr>
                    ) : (
                      products.map((p) => (
                        <tr
                          key={p._id}
                          className="border-b border-black/10 hover:bg-[#EFF5FF] transition-colors"
                        >
                          <td className="px-3 py-2.5 font-mono text-xs font-bold text-muted-foreground">
                            {p.sku}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-black">{p.name}</p>
                            {p.barcode && (
                              <p className="text-[10px] text-muted-foreground">
                                ▐{p.barcode}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground">
                            {p.categoryId?.name || "—"}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs">
                            {p.hsnCode || "—"}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="border-2 bg-black/5 text-black border border-black/20 text-xs">
                              {p.gstRate}%
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-sm">
                            {formatCurrency(p.purchasePrice)}
                          </td>
                          <td className="px-3 py-2.5 font-bold text-sm">
                            {formatCurrency(p.sellingPrice)}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1">
                              <span
                                className={`border-2 text-xs${stockColor(p)}`}
                              >
                                {p.currentStock} {p.unit}
                              </span>
                              {p.currentStock <= p.minStock &&
                                p.currentStock > 0 && (
                                  <AlertTriangle className="w-3 h-3 text-amber-500" />
                                )}
                            </div>
                            {p.minStock > 0 && (
                              <p className="text-[10px] text-muted-foreground">
                                min {p.minStock}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex gap-1">
                              <button
                                onClick={() => openEditProduct(p)}
                                className="border-2 bg-white px-1.5 py-1 text-xs"
                                title="Edit"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => {
                                  setAdjustTarget(p);
                                  setAdjustQty(0);
                                  setAdjustReason("");
                                }}
                                className="border-2 bg-white px-1.5 py-1 text-xs"
                                title="Adjust"
                              >
                                <SlidersHorizontal className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => {
                                  setLedgerProduct(null);
                                  loadLedger(p);
                                  setTab("ledger");
                                }}
                                className="border-2 bg-white px-1.5 py-1 text-xs"
                                title="Ledger"
                              >
                                <BarChart2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── CATEGORIES TAB ── */}
        {tab === "categories" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => setShowAddCat(true)}
                className="border-2 bg-[#024BAB] text-white px-3 py-2 text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            </div>
            {catLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="border-2 p-4 animate-pulse h-16" />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="border-2 p-10 text-center">
                <Tag className="w-10 h-10 mx-auto mb-3 text-[#024BAB]/40" />
                <p className="font-display font-bold">No categories yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Organize products into categories for easier management.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {categories.map((c) => (
                  <div
                    key={c._id}
                    className="border-2 p-4 flex items-start justify-between"
                  >
                    <div>
                      <p className="font-bold text-black">{c.name}</p>
                      {c.parentId && (
                        <p className="text-xs text-muted-foreground">
                          Under: {c.parentId.name}
                        </p>
                      )}
                      {c.description && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {c.description}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteCat(c._id)}
                      className="text-red-400 hover:text-red-600 ml-2 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── GODOWNS TAB ── */}
        {tab === "godowns" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => setShowAddGd(true)}
                className="border-2 bg-[#024BAB] text-white px-3 py-2 text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Godown
              </button>
            </div>
            {gdLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="border-2 p-4 animate-pulse h-20" />
                ))}
              </div>
            ) : godowns.length === 0 ? (
              <div className="border-2 p-10 text-center">
                <Warehouse className="w-10 h-10 mx-auto mb-3 text-[#024BAB]/40" />
                <p className="font-display font-bold">
                  No godowns / warehouses
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Add storage locations to track stock by godown.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {godowns.map((g) => (
                  <div key={g._id} className="border-2 p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div className="w-9 h-9 bg-[#024BAB] border-2 border-black text-white flex items-center justify-center font-bold text-sm">
                        {g.name[0]?.toUpperCase()}
                      </div>
                      {g.isDefault && (
                        <span className="border-2 text-xs">Default</span>
                      )}
                    </div>
                    <p className="font-bold text-black mt-2">{g.name}</p>
                    {g.city && (
                      <p className="text-xs text-muted-foreground">
                        {g.city}
                        {g.state ? `, ${g.state}` : ""}
                      </p>
                    )}
                    {g.address && (
                      <p className="text-xs text-muted-foreground truncate">
                        {g.address}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── STOCK LEDGER TAB ── */}
        {tab === "ledger" && (
          <div className="space-y-3">
            {!ledgerProduct ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-muted-foreground">
                  Select a product to view its complete stock ledger:
                </p>
                <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-full sm:w-80">
                  <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                  <input
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder="Search products..."
                    className="flex-1 text-sm outline-none bg-transparent"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {products
                    .filter(
                      (p) =>
                        !ledgerSearch ||
                        p.name
                          .toLowerCase()
                          .includes(ledgerSearch.toLowerCase()) ||
                        p.sku
                          .toLowerCase()
                          .includes(ledgerSearch.toLowerCase()),
                    )
                    .map((p) => (
                      <button
                        key={p._id}
                        onClick={() => loadLedger(p)}
                        className="border-2 p-4 text-left flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-sm">{p.name}</p>
                          <p className="text-xs font-mono text-muted-foreground">
                            {p.sku}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`border-2 text-xs${stockColor(p)}`}>
                            {p.currentStock} {p.unit}
                          </span>
                          <ChevronRightIcon className="w-4 h-4 text-muted-foreground mt-1 ml-auto" />
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setLedgerProduct(null)}
                    className="border-2 bg-white px-2 py-1 text-xs"
                  >
                    ← Back
                  </button>
                  <div>
                    <p className="font-bold text-black">{ledgerProduct.name}</p>
                    <p className="text-xs font-mono text-muted-foreground">
                      {ledgerProduct.sku} · Current:{" "}
                      <strong>
                        {ledgerProduct.currentStock} {ledgerProduct.unit}
                      </strong>
                    </p>
                  </div>
                </div>
                {ledgerLoading ? (
                  <div className="border-2 p-8 text-center animate-pulse text-muted-foreground">
                    Loading movements...
                  </div>
                ) : ledgerMovements.length === 0 ? (
                  <div className="border-2 p-8 text-center text-muted-foreground">
                    No movements recorded for this product.
                  </div>
                ) : (
                  <div className="border-2 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b-2 border-black bg-[#EFF5FF]">
                            {[
                              "Date",
                              "Type",
                              "Qty",
                              "Rate",
                              "Value",
                              "Ref / Party",
                              "Stock After",
                            ].map((h) => (
                              <th
                                key={h}
                                className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider border-r border-black/10 last:border-r-0"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {ledgerMovements.map((m) => (
                            <tr
                              key={m._id}
                              className="border-b border-black/10 hover:bg-[#EFF5FF] transition-colors"
                            >
                              <td className="px-3 py-2.5 text-muted-foreground text-xs">
                                {formatDate(m.createdAt)}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`border-2 text-xs${MOVEMENT_COLORS[m.type] || "bg-gray-100 text-black"}`}
                                >
                                  {m.type.replace(/_/g, " ")}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-bold">
                                <span
                                  className={
                                    isInward(m.type)
                                      ? "text-green-700"
                                      : "text-red-600"
                                  }
                                >
                                  {isInward(m.type) ? "+" : "−"}
                                  {m.qty}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                {m.rate > 0 ? formatCurrency(m.rate) : "—"}
                              </td>
                              <td className="px-3 py-2.5 font-semibold">
                                {m.value > 0 ? formatCurrency(m.value) : "—"}
                              </td>
                              <td className="px-3 py-2.5">
                                {m.refNumber && (
                                  <p className="font-semibold text-xs">
                                    {m.refNumber}
                                  </p>
                                )}
                                {m.party && (
                                  <p className="text-xs text-muted-foreground">
                                    {m.party}
                                  </p>
                                )}
                                {m.notes && (
                                  <p className="text-[10px] text-muted-foreground italic">
                                    {m.notes}
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-[#024BAB]">
                                {m.stockAfter}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── VALUATION TAB ── */}
        {tab === "valuation" && (
          <div className="space-y-3">
            {valLoading ? (
              <div className="border-2 p-8 text-center animate-pulse text-muted-foreground">
                Calculating valuation...
              </div>
            ) : !valuation ? null : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: "Products in Stock",
                      value: String(valuation.count),
                      icon: Package,
                      color: "bg-[#024BAB]",
                    },
                    {
                      label: "Stock Cost Value",
                      value: formatCurrency(valuation.totalStockValue),
                      icon: TrendingDown,
                      color: "bg-green-600",
                    },
                    {
                      label: "MRP / Sell Value",
                      value: formatCurrency(valuation.totalMrpValue),
                      icon: IndianRupee,
                      color: "bg-[#FA731C]",
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="border-2 p-4 flex items-center gap-3"
                    >
                      <div
                        className={`w-9 h-9 ${s.color} border-2 border-black flex items-center justify-center shrink-0`}
                      >
                        <s.icon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {s.label}
                        </p>
                        <p className="font-display font-bold text-lg">
                          {s.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-2 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b-2 border-black bg-[#EFF5FF]">
                          {[
                            "SKU",
                            "Product",
                            "Category",
                            "HSN",
                            "GST %",
                            "Qty",
                            "Unit",
                            "Cost/Unit",
                            "Sell/Unit",
                            "Stock Value",
                            "MRP Value",
                          ].map((h) => (
                            <th
                              key={h}
                              className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider border-r border-black/10 last:border-r-0"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {valuation.rows.map((r) => (
                          <tr
                            key={r._id}
                            className="border-b border-black/10 hover:bg-[#EFF5FF]"
                          >
                            <td className="px-3 py-2.5 font-mono text-xs font-bold text-muted-foreground">
                              {r.sku}
                            </td>
                            <td className="px-3 py-2.5 font-semibold">
                              {r.name}
                            </td>
                            <td className="px-3 py-2.5 text-xs text-muted-foreground">
                              {r.category}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs">
                              {r.hsnCode || "—"}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <span className="border-2 bg-black/5 text-black border border-black/20 text-xs">
                                {r.gstRate}%
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-bold text-[#024BAB]">
                              {r.currentStock}
                            </td>
                            <td className="px-3 py-2.5 text-xs text-muted-foreground">
                              {r.unit}
                            </td>
                            <td className="px-3 py-2.5">
                              {formatCurrency(r.purchasePrice)}
                            </td>
                            <td className="px-3 py-2.5">
                              {formatCurrency(r.sellingPrice)}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-green-700">
                              {formatCurrency(r.stockValue)}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-[#FA731C]">
                              {formatCurrency(r.mrpValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-black bg-[#EFF5FF]">
                          <td
                            colSpan={9}
                            className="px-3 py-3 font-bold text-right text-sm"
                          >
                            Total
                          </td>
                          <td className="px-3 py-3 font-bold text-green-700">
                            {formatCurrency(valuation.totalStockValue)}
                          </td>
                          <td className="px-3 py-3 font-bold text-[#FA731C]">
                            {formatCurrency(valuation.totalMrpValue)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── LOW STOCK TAB ── */}
        {tab === "low-stock" && (
          <div>
            {lowStock.length === 0 ? (
              <div className="border-2 p-10 text-center">
                <Package className="w-10 h-10 mx-auto mb-3 text-green-500/60" />
                <p className="font-display font-bold text-base">
                  All stock levels are healthy
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  No products below minimum stock threshold.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {lowStock.map((p) => {
                  const pct =
                    p.minStock > 0
                      ? Math.min(100, (p.currentStock / p.minStock) * 100)
                      : 0;
                  return (
                    <div
                      key={p._id}
                      className={`border-2 p-5 border-l-4${p.currentStock === 0 ? "border-red-500" : "border-amber-400"}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="min-w-0">
                          <p className="font-bold text-black truncate">
                            {p.name}
                          </p>
                          <p className="text-xs font-mono text-muted-foreground">
                            {p.sku}
                          </p>
                        </div>
                        <AlertTriangle
                          className={`w-5 h-5 shrink-0 ml-2 ${p.currentStock === 0 ? "text-red-500" : "text-amber-500"}`}
                        />
                      </div>
                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>
                            Current:{" "}
                            <span
                              className={
                                p.currentStock === 0
                                  ? "text-red-600"
                                  : "text-amber-600"
                              }
                            >
                              {p.currentStock} {p.unit}
                            </span>
                          </span>
                          <span>
                            Min: {p.minStock} {p.unit}
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 border border-black/20 h-2 rounded">
                          <div
                            className={`h-full rounded ${p.currentStock === 0 ? "bg-red-500" : "bg-amber-400"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <span
                            className={`border-2 text-xs${p.currentStock === 0 ? "border-2" : "border-2"}`}
                          >
                            {p.currentStock === 0
                              ? "Out of Stock"
                              : "Low Stock"}
                          </span>
                          <button
                            onClick={() => {
                              setAdjustTarget(p);
                              setAdjustQty(0);
                              setAdjustReason("");
                            }}
                            className="border-2 bg-white px-2 py-0.5 text-xs flex items-center gap-1"
                          >
                            <SlidersHorizontal className="w-3 h-3" /> Adjust
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TRANSFER TAB ── */}
        {tab === "transfer" && (
          <div className="max-w-lg space-y-4">
            <div className="border-2 p-5">
              <h3 className="font-display font-bold text-base mb-4">
                Stock Transfer Between Godowns
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Product *
                  </label>
                  <select
                    value={transferForm.productId}
                    onChange={(e) =>
                      setTransferForm((f) => ({
                        ...f,
                        productId: e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] bg-white"
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — Stock: {p.currentStock} {p.unit}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      From Godown
                    </label>
                    <select
                      value={transferForm.fromGodownId}
                      onChange={(e) =>
                        setTransferForm((f) => ({
                          ...f,
                          fromGodownId: e.target.value,
                        }))
                      }
                      className="w-full border-2 border-black px-3 py-2 text-sm outline-none bg-white"
                    >
                      <option value="">Main Store</option>
                      {godowns.map((g) => (
                        <option key={g._id} value={g._id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      To Godown
                    </label>
                    <select
                      value={transferForm.toGodownId}
                      onChange={(e) =>
                        setTransferForm((f) => ({
                          ...f,
                          toGodownId: e.target.value,
                        }))
                      }
                      className="w-full border-2 border-black px-3 py-2 text-sm outline-none bg-white"
                    >
                      <option value="">Main Store</option>
                      {godowns.map((g) => (
                        <option key={g._id} value={g._id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={transferForm.qty}
                    onChange={(e) =>
                      setTransferForm((f) => ({ ...f, qty: +e.target.value }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Notes
                  </label>
                  <input
                    value={transferForm.notes}
                    onChange={(e) =>
                      setTransferForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    placeholder="Reason for transfer..."
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                <button
                  onClick={handleTransfer}
                  disabled={transferring}
                  className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm w-full disabled:opacity-60"
                >
                  {transferring ? "Recording..." : "Record Transfer"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Add / Edit Product Modal ── */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="border-2 bg-white w-full max-w-2xl my-4">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">
                {editProduct ? "Edit Product" : "Add Product"}
              </h2>
              <button
                onClick={() => setShowAddProduct(false)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Name */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Product Name *
                  </label>
                  <input
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="HP Laptop 15"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* SKU */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    SKU *
                  </label>
                  <input
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, sku: e.target.value }))
                    }
                    placeholder="PROD-001"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Barcode */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Barcode / QR
                  </label>
                  <input
                    value={productForm.barcode}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, barcode: e.target.value }))
                    }
                    placeholder="8901234567890"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Category */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Category
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        categoryId: e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] bg-white"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* HSN */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    HSN / SAC Code
                  </label>
                  <input
                    value={productForm.hsnCode}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, hsnCode: e.target.value }))
                    }
                    placeholder="8471"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* GST */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    GST Rate %
                  </label>
                  <select
                    value={productForm.gstRate}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        gstRate: +e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none bg-white"
                  >
                    {GST_RATES.map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                </div>
                {/* Unit */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Unit
                  </label>
                  <select
                    value={productForm.unit}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, unit: e.target.value }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Purchase Price */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Purchase Price ₹ *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.purchasePrice}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        purchasePrice: +e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Selling Price */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Selling Price ₹ *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.sellingPrice}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        sellingPrice: +e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Min Stock */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Min Stock (Reorder Alert)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.minStock}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        minStock: +e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Max Stock */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Max Stock
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.maxStock}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        maxStock: +e.target.value,
                      }))
                    }
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                {/* Opening Stock (only for new products) */}
                {!editProduct && (
                  <>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Opening Stock
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={productForm.openingStock}
                        onChange={(e) =>
                          setProductForm((f) => ({
                            ...f,
                            openingStock: +e.target.value,
                          }))
                        }
                        className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Opening Rate ₹
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={productForm.openingRate}
                        onChange={(e) =>
                          setProductForm((f) => ({
                            ...f,
                            openingRate: +e.target.value,
                          }))
                        }
                        className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                      />
                    </div>
                  </>
                )}
                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Description
                  </label>
                  <textarea
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        description: e.target.value,
                      }))
                    }
                    rows={2}
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] resize-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setShowAddProduct(false)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProduct}
                disabled={prodSaving}
                className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {prodSaving
                  ? "Saving..."
                  : editProduct
                    ? "Update Product"
                    : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Category Modal ── */}
      {showAddCat && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 bg-white w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">Add Category</h2>
              <button
                onClick={() => setShowAddCat(false)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Name *
                </label>
                <input
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Electronics"
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Parent Category
                </label>
                <select
                  value={catForm.parentId}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, parentId: e.target.value }))
                  }
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none bg-white"
                >
                  <option value="">None (top-level)</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Description
                </label>
                <input
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setShowAddCat(false)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCat}
                disabled={catSaving}
                className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {catSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Godown Modal ── */}
      {showAddGd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 bg-white w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">
                Add Godown / Warehouse
              </h2>
              <button
                onClick={() => setShowAddGd(false)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {[
                { key: "name", label: "Name *", placeholder: "Main Warehouse" },
                {
                  key: "address",
                  label: "Address",
                  placeholder: "Plot 45, MIDC",
                },
                { key: "city", label: "City", placeholder: "Mumbai" },
                { key: "state", label: "State", placeholder: "Maharashtra" },
                { key: "pincode", label: "Pincode", placeholder: "400001" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    {label}
                  </label>
                  <input
                    value={gdForm[key as keyof typeof gdForm]}
                    onChange={(e) =>
                      setGdForm((f) => ({ ...f, [key]: e.target.value }))
                    }
                    placeholder={placeholder}
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setShowAddGd(false)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveGd}
                disabled={gdSaving}
                className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {gdSaving ? "Saving..." : "Save Godown"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Stock Adjustment Modal ── */}
      {adjustTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 bg-white w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <div>
                <h2 className="font-display font-bold text-base">
                  Adjust Stock
                </h2>
                <p className="text-xs text-muted-foreground">
                  {adjustTarget.name} · {adjustTarget.sku}
                </p>
              </div>
              <button
                onClick={() => setAdjustTarget(null)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="border-2 p-3 bg-[#EFF5FF] flex items-center justify-between">
                <span className="text-sm font-semibold text-muted-foreground">
                  Current Stock
                </span>
                <span className="font-bold text-lg">
                  {adjustTarget.currentStock} {adjustTarget.unit}
                </span>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Adjustment (+inward / −outward)
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAdjustQty((q) => q - 1)}
                    className="border-2 bg-white px-3 py-2 font-bold text-red-600 text-lg"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(+e.target.value)}
                    className="flex-1 border-2 border-black px-3 py-2 text-sm text-center outline-none font-bold"
                  />
                  <button
                    onClick={() => setAdjustQty((q) => q + 1)}
                    className="border-2 bg-white px-3 py-2 font-bold text-green-600 text-lg"
                  >
                    +
                  </button>
                </div>
                {adjustQty !== 0 && (
                  <p className="text-xs text-center mt-1 text-muted-foreground">
                    New:{" "}
                    <strong
                      className={
                        adjustQty > 0 ? "text-green-700" : "text-red-600"
                      }
                    >
                      {adjustTarget.currentStock + adjustQty}{" "}
                      {adjustTarget.unit}
                    </strong>
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Reason
                </label>
                <input
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Damaged, opening stock correction..."
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setAdjustTarget(null)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleAdjust}
                disabled={adjusting || adjustQty === 0}
                className={`border-2 text-white px-4 py-2 text-sm flex-1 disabled:opacity-60${adjustQty >= 0 ? "bg-green-600" : "bg-red-500"}`}
              >
                {adjusting
                  ? "Saving..."
                  : adjustQty > 0
                    ? `+${adjustQty} Add Stock`
                    : `${adjustQty} Remove Stock`}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
