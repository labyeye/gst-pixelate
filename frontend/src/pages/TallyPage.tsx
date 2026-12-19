import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { tallyAPI } from "@/services/api";
import {
  RefreshCw,
  Wifi,
  WifiOff,
  Upload,
  Download,
  Users,
  CheckCircle,
  AlertCircle,
  Settings2,
  ArrowRight,
  Clock,
  Building2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────────

interface TallyConfig {
  enabled: boolean;
  host: string;
  port: number;
  companyName: string;
  lastSyncAt: string | null;
  lastPingAt: string | null;
  lastPingOk: boolean;
}

interface SyncStatus {
  total: number;
  synced: number;
  unsynced: number;
  tallyConnected: boolean;
  tallyHost: string;
  tallyCompany: string;
  lastSyncAt: string | null;
  configSaved: boolean;
}

type AlertState = { type: "ok" | "err"; msg: string } | null;
type Tab = "setup" | "sync";

// ─── Alert component ────────────────────────────────────────────────────────

function Alert({ state }: { state: AlertState }) {
  if (!state) return null;
  const ok = state.type === "ok";
  return (
    <div
      className={`flex items-center gap-2 text-xs p-2.5 border-2 ${ok ? "border-green-500 bg-green-50 text-green-800" : "border-red-500 bg-red-50 text-red-800"}`}
    >
      {ok ? (
        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      )}
      <span className="font-medium">{state.msg}</span>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function TallyPage() {
  const [tab, setTab] = useState<Tab>("setup");

  // Config form state
  const [cfg, setCfg] = useState<TallyConfig>({
    enabled: false,
    host: "http://localhost",
    port: 9000,
    companyName: "",
    lastSyncAt: null,
    lastPingAt: null,
    lastPingOk: false,
  });
  const [cfgLoading, setCfgLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveAlert, setSaveAlert] = useState<AlertState>(null);

  // Connection
  const [pingLoading, setPingLoading] = useState(false);
  const [pingAlert, setPingAlert] = useState<AlertState>(null);

  // Sync
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushAlert, setPushAlert] = useState<AlertState>(null);
  const [custLoading, setCustLoading] = useState(false);
  const [custAlert, setCustAlert] = useState<AlertState>(null);

  const errMsg = (err: unknown) =>
    (err as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || "Something went wrong";

  useEffect(() => {
    tallyAPI
      .getConfig()
      .then((r) => setCfg(r.data))
      .catch(console.error)
      .finally(() => setCfgLoading(false));
    tallyAPI
      .syncStatus()
      .then((r) => setStatus(r.data))
      .catch(console.error);
  }, []);

  // ── Save config ──────────────────────────────────────────────────────────
  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveAlert(null);
    try {
      await tallyAPI.saveConfig({
        host: cfg.host,
        port: cfg.port,
        companyName: cfg.companyName,
        enabled: cfg.enabled,
      });
      setSaveAlert({
        type: "ok",
        msg: "Configuration saved. Click Test Connection to verify.",
      });
    } catch (err) {
      setSaveAlert({ type: "err", msg: errMsg(err) });
    }
    setSaveLoading(false);
  };

  // ── Test connection ──────────────────────────────────────────────────────
  const testConnection = async () => {
    setPingLoading(true);
    setPingAlert(null);
    try {
      const r = await tallyAPI.ping();
      if (r.data.connected) {
        setPingAlert({
          type: "ok",
          msg: `Connected to Tally at ${r.data.host}`,
        });
        setCfg((c) => ({
          ...c,
          lastPingOk: true,
          lastPingAt: new Date().toISOString(),
        }));
      } else {
        setPingAlert({
          type: "err",
          msg: `Cannot reach Tally at ${r.data.host} — ${r.data.error || "no response"}`,
        });
        setCfg((c) => ({ ...c, lastPingOk: false }));
      }
    } catch {
      setPingAlert({
        type: "err",
        msg: "Network error — is the backend running?",
      });
    }
    setPingLoading(false);
  };

  // ── Push invoices ────────────────────────────────────────────────────────
  const pushInvoices = async () => {
    setPushLoading(true);
    setPushAlert(null);
    try {
      const r = await tallyAPI.pushInvoices();
      setPushAlert({
        type: "ok",
        msg: `Pushed ${r.data.pushed} invoices to Tally as Sales Vouchers.`,
      });
      tallyAPI
        .syncStatus()
        .then((r) => setStatus(r.data))
        .catch(console.error);
    } catch (err) {
      setPushAlert({ type: "err", msg: errMsg(err) });
    }
    setPushLoading(false);
  };

  // ── Sync customers ───────────────────────────────────────────────────────
  const syncCustomers = async () => {
    setCustLoading(true);
    setCustAlert(null);
    try {
      const r = await tallyAPI.syncCustomers();
      setCustAlert({
        type: "ok",
        msg: `${r.data.synced} customers created as Sundry Debtors in Tally.`,
      });
    } catch (err) {
      setCustAlert({ type: "err", msg: errMsg(err) });
    }
    setCustLoading(false);
  };

  // ── Connection pill ──────────────────────────────────────────────────────
  const ok = cfg.lastPingOk;
  const ConnPill = () => (
    <div
      className={`inline-flex items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs font-bold ${ok ? "bg-green-500 text-white" : "bg-red-400 text-white"}`}
    >
      {ok ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
      {ok ? "Connected" : "Not connected"}
    </div>
  );

  return (
    <AppLayout title="Tally ERP Integration">
      <div className="space-y-5 max-w-3xl">
        {/* Header card */}
        <div className="border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#FA731C] border-2 border-black flex items-center justify-center shrink-0">
              <span className="font-display font-bold text-white text-xl">
                T
              </span>
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-black">
                Tally ERP Sync
              </h2>
              <p className="text-xs text-muted-foreground">
                {cfg.companyName ? (
                  <>
                    <strong className="text-black">{cfg.companyName}</strong> ·{" "}
                    {cfg.host}:{cfg.port}
                  </>
                ) : (
                  "Configure your Tally connection below"
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {!cfgLoading && <ConnPill />}
            {cfg.lastSyncAt && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Synced {formatDate(cfg.lastSyncAt)}
              </span>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b-2 border-black">
          {(
            [
              ["setup", "Setup & Connection"],
              ["sync", "Sync Data"],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-bold border-2 border-b-0 transition-colors -mb-0.5 ${
                tab === t
                  ? "bg-[#024BAB] text-white border-black"
                  : "bg-white text-black border-transparent hover:border-black/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ══════════ SETUP TAB ══════════ */}
        {tab === "setup" && (
          <div className="space-y-5">
            {/* How multi-client works */}
            <div className="border-2 p-5 bg-[#EFF5FF]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#024BAB] mb-3">
                How multi-client Tally sync works
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    n: "1",
                    title: "Each client logs in",
                    desc: "Every NestGST account is fully isolated. Client A's invoices never touch Client B's Tally.",
                  },
                  {
                    n: "2",
                    title: "Each saves their own Tally",
                    desc: "Every client enters the IP of their own Tally machine and their company name — stored only on their account.",
                  },
                  {
                    n: "3",
                    title: "Sync independently",
                    desc: "Push invoices and sync customers are scoped strictly to that tenant's Tally instance.",
                  },
                ].map((s) => (
                  <div key={s.n} className="flex gap-3">
                    <div className="w-6 h-6 bg-[#024BAB] border-2 border-black text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {s.n}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-black">{s.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Config form */}
            <div className="border-2 p-5">
              <div className="flex items-center gap-2 mb-5">
                <Settings2 className="w-5 h-5 text-[#024BAB]" />
                <h3 className="font-display font-bold text-base">
                  Your Tally Connection
                </h3>
              </div>

              {cfgLoading ? (
                <div className="space-y-3 animate-pulse">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-10 bg-gray-100 rounded" />
                  ))}
                </div>
              ) : (
                <form onSubmit={saveConfig} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-black mb-1.5">
                        Tally Host
                        <span className="text-muted-foreground font-normal text-xs ml-1">
                          (IP of the machine running Tally)
                        </span>
                      </label>
                      <input
                        value={cfg.host}
                        onChange={(e) =>
                          setCfg((c) => ({ ...c, host: e.target.value }))
                        }
                        placeholder="http://192.168.1.10"
                        className="border-2 w-full px-3 py-2.5 text-sm font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-black mb-1.5">
                        Port
                        <span className="text-muted-foreground font-normal text-xs ml-1">
                          (default 9000)
                        </span>
                      </label>
                      <input
                        type="number"
                        value={cfg.port}
                        onChange={(e) =>
                          setCfg((c) => ({
                            ...c,
                            port: Number(e.target.value),
                          }))
                        }
                        placeholder="9000"
                        className="border-2 w-full px-3 py-2.5 text-sm font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-black mb-1.5">
                      Tally Company Name
                      <span className="text-muted-foreground font-normal text-xs ml-1">
                        (must match Tally exactly)
                      </span>
                    </label>
                    <div className="flex items-center border-2 border-black">
                      <Building2 className="w-4 h-4 ml-3 text-muted-foreground shrink-0" />
                      <input
                        value={cfg.companyName}
                        onChange={(e) =>
                          setCfg((c) => ({ ...c, companyName: e.target.value }))
                        }
                        placeholder="Acme Pvt Ltd"
                        className="flex-1 px-3 py-2.5 text-sm bg-white outline-none"
                        required
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Case-sensitive — copy it exactly as shown in Tally's
                      company list
                    </p>
                  </div>

                  {/* Enable toggle */}
                  <div
                    className="flex items-center gap-3 border-2 border-black p-3 cursor-pointer"
                    onClick={() =>
                      setCfg((c) => ({ ...c, enabled: !c.enabled }))
                    }
                  >
                    <div
                      className={`w-10 h-5 border-2 border-black relative transition-colors shrink-0 ${cfg.enabled ? "bg-green-500" : "bg-gray-200"}`}
                    >
                      <span
                        className={`absolute top-0 w-4 h-4 bg-white border-2 border-black transition-transform ${cfg.enabled ? "translate-x-[22px]" : "translate-x-0"}`}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-black select-none">
                        {cfg.enabled
                          ? "Tally sync enabled"
                          : "Tally sync disabled"}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Must be enabled before pushing invoices or syncing
                        customers
                      </p>
                    </div>
                  </div>

                  {saveAlert && <Alert state={saveAlert} />}

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={saveLoading}
                      className="border-2 bg-[#024BAB] text-white px-5 py-2.5 text-sm flex items-center gap-2"
                    >
                      {saveLoading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                      {saveLoading ? "Saving..." : "Save Configuration"}
                    </button>
                    <button
                      type="button"
                      onClick={testConnection}
                      disabled={pingLoading}
                      className="border-2 bg-white text-black px-5 py-2.5 text-sm flex items-center gap-2"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${pingLoading ? "animate-spin" : ""}`}
                      />
                      {pingLoading ? "Testing..." : "Test Connection"}
                    </button>
                  </div>
                  {pingAlert && <Alert state={pingAlert} />}
                </form>
              )}
            </div>

            {/* How to enable Tally HTTP API */}
            <div className="border-2 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
                Enable Tally HTTP API (one-time setup per client)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-bold text-black mb-2">
                    Steps in TallyPrime / Tally ERP 9:
                  </p>
                  <ol className="space-y-2 text-xs text-muted-foreground list-decimal list-inside">
                    <li>
                      Open Tally → press{" "}
                      <kbd className="bg-black/5 border border-black/20 px-1.5 py-0.5 font-mono">
                        F12
                      </kbd>
                    </li>
                    <li>
                      Go to{" "}
                      <strong className="text-black">
                        Configure → Advanced Configuration
                      </strong>
                    </li>
                    <li>
                      Enable{" "}
                      <strong className="text-black">Allow Data Access</strong>{" "}
                      → Yes
                    </li>
                    <li>
                      Note the port (default{" "}
                      <code className="text-black font-mono bg-black/5 px-1">
                        9000
                      </code>
                      )
                    </li>
                    <li>
                      Restart Tally, then save config and click Test Connection
                      above
                    </li>
                  </ol>
                </div>
                <div>
                  <p className="text-xs font-bold text-black mb-2">
                    Note about authentication:
                  </p>
                  <div className="bg-[#0a0a0a] text-green-400 font-mono text-[11px] p-3 border-2 border-black space-y-1 mb-2">
                    <p className="text-gray-500">
                      # Tally has NO username/password.
                    </p>
                    <p className="text-gray-500">
                      # Your NestGST login credentials
                    </p>
                    <p className="text-gray-500">
                      # keep every client's data isolated.
                    </p>
                    <p className="mt-1">HOST = http://&lt;client-ip&gt;</p>
                    <p>PORT = 9000</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Client A's host is stored only on Client A's account. Client
                    B never sees it.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════ SYNC TAB ══════════ */}
        {tab === "sync" && (
          <div className="space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: "Total Invoices",
                  value: status?.total ?? "—",
                  color: "bg-[#024BAB]",
                  sub: "in NestGST",
                },
                {
                  label: "Synced to Tally",
                  value: status?.synced ?? "—",
                  color: "bg-green-500",
                  sub: "vouchers created",
                },
                {
                  label: "Pending Sync",
                  value: status?.unsynced ?? "—",
                  color: "bg-[#FA731C]",
                  sub: "not yet pushed",
                },
              ].map((s) => (
                <div key={s.label} className="border-2 p-5">
                  <div
                    className={`w-8 h-8 ${s.color}border-2 border-black mb-3`}
                  />
                  <p className="font-display font-bold text-2xl text-black">
                    {s.value}
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
                    {s.label}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* Not enabled warning */}
            {status && !status.configSaved && (
              <div className="border-2 border-[#FA731C] bg-orange-50 p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#FA731C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-black">
                    Tally integration not enabled
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Go to the{" "}
                    <button
                      className="underline font-bold text-black"
                      onClick={() => setTab("setup")}
                    >
                      Setup tab
                    </button>{" "}
                    → save your Tally host/port and toggle it on before syncing.
                  </p>
                </div>
              </div>
            )}

            {/* Sync cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border-2 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-[#024BAB] border-2 border-black flex items-center justify-center">
                    <Upload className="w-4 h-4 text-white" />
                  </div>
                  <p className="font-display font-bold text-sm">
                    Push Invoices → Tally
                  </p>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  All unsynced NestGST invoices are pushed as{" "}
                  <strong className="text-black">Sales Vouchers</strong> into{" "}
                  <strong className="text-black">
                    {status?.tallyCompany || cfg.companyName || "your Tally"}
                  </strong>
                  .
                </p>
                {pushAlert && (
                  <div className="mb-3">
                    <Alert state={pushAlert} />
                  </div>
                )}
                <button
                  onClick={pushInvoices}
                  disabled={pushLoading || !status?.tallyConnected}
                  className="border-2 bg-[#024BAB] text-white px-4 py-2.5 text-sm flex items-center gap-2 disabled:opacity-50 w-full justify-center"
                >
                  <Upload
                    className={`w-4 h-4 ${pushLoading ? "animate-bounce" : ""}`}
                  />
                  {pushLoading
                    ? "Pushing invoices..."
                    : `Push ${status?.unsynced ?? ""} Invoices`}
                </button>
              </div>

              <div className="border-2 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-[#FA731C] border-2 border-black flex items-center justify-center">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <p className="font-display font-bold text-sm">
                    Sync Customers → Ledgers
                  </p>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  Creates all active NestGST customers as{" "}
                  <strong className="text-black">Sundry Debtors</strong> ledgers
                  in Tally, with GSTIN attached automatically.
                </p>
                {custAlert && (
                  <div className="mb-3">
                    <Alert state={custAlert} />
                  </div>
                )}
                <button
                  onClick={syncCustomers}
                  disabled={custLoading || !status?.tallyConnected}
                  className="border-2 bg-[#FA731C] text-white px-4 py-2.5 text-sm flex items-center gap-2 disabled:opacity-50 w-full justify-center"
                >
                  <Download
                    className={`w-4 h-4 ${custLoading ? "animate-bounce" : ""}`}
                  />
                  {custLoading ? "Creating ledgers..." : "Sync Customers"}
                </button>
              </div>
            </div>

            {/* Last sync info */}
            {status?.lastSyncAt && (
              <div className="border-2 p-4 flex items-center gap-3">
                <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                <p className="text-xs text-muted-foreground">
                  Last sync:{" "}
                  <strong className="text-black">
                    {formatDate(status.lastSyncAt)}
                  </strong>
                  {" · "}Tally server:{" "}
                  <code className="text-black text-[11px] bg-black/5 px-1">
                    {status.tallyHost}
                  </code>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
