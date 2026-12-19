import { useState } from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { gstAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import { FileSpreadsheet, Download, RefreshCw, Info } from "lucide-react";

const MONTHS = [
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Jan",
  "Feb",
  "Mar",
];
const CURRENT_FY = (() => {
  const now = new Date();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  return m >= 4 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
})();

type ReturnType = "GSTR-1" | "GSTR-3B";

interface GSTR1Data {
  period: string;
  financialYear: string;
  summary: {
    totalInvoices: number;
    totalTaxable: number;
    totalIGST: number;
    totalCGST: number;
    totalSGST: number;
    totalTax: number;
  };
  b2b: unknown[];
}

interface GSTR3BData {
  period: string;
  financialYear: string;
  section3_1: {
    taxableSupplies: number;
    igst: number;
    cgst: number;
    sgst: number;
  };
  section4: {
    itcAvailable: { igst: number; cgst: number; sgst: number; total: number };
  };
  section6_1: {
    netPayable: number;
    igstPayable: number;
    cgstPayable: number;
    sgstPayable: number;
  };
}

export default function GSTReturnsPage() {
  const [returnType, setReturnType] = useState<ReturnType>("GSTR-1");
  const [period, setPeriod] = useState(MONTHS[new Date().getMonth()]);
  const [fy, setFy] = useState(CURRENT_FY);
  const { tenant } = useAuth();
  const isGstDisabled = ["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(
    tenant?.gstType || "REGULAR",
  );
  const [loading, setLoading] = useState(false);
  const [gstr1, setGstr1] = useState<GSTR1Data | null>(null);
  const [gstr3b, setGstr3b] = useState<GSTR3BData | null>(null);

  const fetchReturn = async () => {
    setLoading(true);
    try {
      if (returnType === "GSTR-1") {
        const r = await gstAPI.gstr1(period, fy);
        setGstr1(r.data);
        setGstr3b(null);
      } else {
        const r = await gstAPI.gstr3b(period, fy);
        setGstr3b(r.data);
        setGstr1(null);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <AppLayout title="GST Returns">
      <div className="space-y-5">
        {isGstDisabled && (
          <div className="border-2 border-black bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-bold text-sm text-black">
                  Not applicable ({tenant?.gstType?.replace(/_/g, " ")} Mode)
                </h3>
                <p className="text-xs text-gray-700 mt-1">
                  GSTR-1 and GSTR-3B filings are disabled because your business is currently in{" "}
                  <strong>{tenant?.gstType}</strong> mode. If you register for Regular GST later,
                  you can enable it anytime in Settings.
                </p>
              </div>
            </div>
            <Link
              to="/settings"
              className="border-2 border-black bg-white px-4 py-2 text-xs font-bold shrink-0 hover:bg-gray-50"
            >
              Billing Mode Settings
            </Link>
          </div>
        )}
        {/* Controls */}
        <div className="border-2 p-4 flex flex-wrap gap-3 items-center">
          <div className="flex gap-1">
            {(["GSTR-1", "GSTR-3B"] as ReturnType[]).map((t) => (
              <button
                key={t}
                onClick={() => setReturnType(t)}
                className={`border-2 px-4 py-2 text-sm font-bold transition-colors${returnType === t ? "bg-[#024BAB] text-white" : "bg-white text-black"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="border-2 px-3 py-2 text-sm"
          >
            {MONTHS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select
            value={fy}
            onChange={(e) => setFy(e.target.value)}
            className="border-2 px-3 py-2 text-sm"
          >
            {["2023-2024", "2024-2025", "2025-2026", "2026-2027"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <button
            onClick={fetchReturn}
            disabled={loading}
            className="border-2 bg-[#FA731C] text-white px-4 py-2 text-sm flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Generate
          </button>
          {(gstr1 || gstr3b) && (
            <button className="border-2 bg-green-500 text-white px-4 py-2 text-sm flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export JSON
            </button>
          )}
        </div>

        {/* GSTR-1 Results */}
        {gstr1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                {
                  label: "Total Invoices",
                  value: String(gstr1.summary.totalInvoices),
                },
                {
                  label: "Taxable Amount",
                  value: formatCurrency(gstr1.summary.totalTaxable),
                },
                {
                  label: "IGST",
                  value: formatCurrency(gstr1.summary.totalIGST),
                },
                {
                  label: "CGST",
                  value: formatCurrency(gstr1.summary.totalCGST),
                },
                {
                  label: "SGST",
                  value: formatCurrency(gstr1.summary.totalSGST),
                },
                {
                  label: "Total Tax",
                  value: formatCurrency(gstr1.summary.totalTax),
                },
              ].map((s) => (
                <div key={s.label} className="border-2 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    {s.label}
                  </p>
                  <p className="font-display font-bold text-lg text-black">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="border-2 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileSpreadsheet className="w-5 h-5 text-[#024BAB]" />
                <h3 className="font-display font-bold text-base">
                  GSTR-1 — {gstr1.period} {gstr1.financialYear}
                </h3>
                <span className="border-2 ml-auto">
                  {gstr1.b2b.length} B2B Records
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                GSTR-1 data generated. Review and submit on GST portal.
              </p>
            </div>
          </div>
        )}

        {/* GSTR-3B Results */}
        {gstr3b && (
          <div className="space-y-4">
            <div className="border-2 p-5">
              <h3 className="font-display font-bold text-base mb-4">
                GSTR-3B — {gstr3b.period} {gstr3b.financialYear}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="border-2 border-black p-4">
                  <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
                    3.1 Outward Supplies
                  </p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Taxable</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section3_1.taxableSupplies)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>IGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section3_1.igst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section3_1.cgst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section3_1.sgst)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="border-2 border-black p-4">
                  <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
                    4. ITC Available
                  </p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>IGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section4.itcAvailable.igst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section4.itcAvailable.cgst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section4.itcAvailable.sgst)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-black/20 pt-1 font-bold">
                      <span>Total ITC</span>
                      <span className="text-green-600">
                        {formatCurrency(gstr3b.section4.itcAvailable.total)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="border-2 border-black p-4 bg-[#024BAB]/5">
                  <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
                    6.1 Tax Payable
                  </p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>IGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section6_1.igstPayable)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section6_1.cgstPayable)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST</span>
                      <span className="font-bold">
                        {formatCurrency(gstr3b.section6_1.sgstPayable)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t-2 border-black pt-1">
                      <span className="font-bold">Net Payable</span>
                      <span className="font-display font-bold text-lg text-[#024BAB]">
                        {formatCurrency(gstr3b.section6_1.netPayable)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!gstr1 && !gstr3b && !loading && (
          <div className="border-2 p-10 text-center">
            <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 text-[#024BAB]/40" />
            <p className="font-display font-bold text-base text-black mb-1">
              Generate GST Return
            </p>
            <p className="text-sm text-muted-foreground">
              Select return type, period, and financial year, then click
              Generate.
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
