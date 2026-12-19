"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Phone,
  Mail,
  TrendingUp,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Edit,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST",
];
const statusColors: Record<string, string> = {
  NEW: "nb-tag-blue",
  CONTACTED: "nb-tag-indigo",
  QUALIFIED: "nb-tag-teal",
  PROPOSAL: "nb-tag-orange",
  NEGOTIATION: "nb-tag-yellow",
  WON: "nb-tag-green",
  LOST: "nb-tag-red",
};

const mockLeads = [
  {
    _id: "1",
    name: "Ramesh Sharma",
    company: "Sharma Enterprises",
    mobile: "9876543210",
    email: "ramesh@sharma.com",
    status: "QUALIFIED",
    value: 250000,
    source: "REFERRAL",
    nextFollowUp: "2026-06-10",
  },
  {
    _id: "2",
    name: "Priya Mehta",
    company: "Mehta Industries",
    mobile: "8765432109",
    email: "priya@mehta.com",
    status: "PROPOSAL",
    value: 480000,
    source: "WEBSITE",
    nextFollowUp: "2026-06-08",
  },
  {
    _id: "3",
    name: "Suresh Patel",
    company: "Patel Traders",
    mobile: "7654321098",
    email: "suresh@patel.com",
    status: "NEW",
    value: 120000,
    source: "COLD_CALL",
    nextFollowUp: "2026-06-12",
  },
  {
    _id: "4",
    name: "Kavita Joshi",
    company: "Joshi & Sons",
    mobile: "6543210987",
    email: "kavita@joshi.com",
    status: "WON",
    value: 350000,
    source: "EXHIBITION",
    nextFollowUp: null,
  },
  {
    _id: "5",
    name: "Amit Kumar",
    company: "Kumar Solutions",
    mobile: "9432109876",
    email: "amit@kumar.com",
    status: "NEGOTIATION",
    value: 780000,
    source: "SOCIAL",
    nextFollowUp: "2026-06-07",
  },
];

export default function CRMPage() {
  const [activeStatus, setActiveStatus] = useState("ALL");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    company: "",
    mobile: "",
    email: "",
    value: "",
    source: "WEBSITE",
  });

  const filtered =
    activeStatus === "ALL"
      ? mockLeads
      : mockLeads.filter((l) => l.status === activeStatus);

  const pipeline = STATUSES.map((s) => ({
    status: s,
    count: mockLeads.filter((l) => l.status === s).length,
    value: mockLeads
      .filter((l) => l.status === s)
      .reduce((sum, l) => sum + (l.value || 0), 0),
  }));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">CRM — Leads</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {mockLeads.length} total leads
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> New Lead
        </button>
      </div>

      {/* Pipeline view */}
      <div className="nb-card p-4">
        <h2 className="font-display font-black text-sm mb-3 uppercase tracking-wider">
          Sales Pipeline
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {pipeline.map((stage, i) => (
            <div
              key={stage.status}
              className="flex items-center gap-2 shrink-0"
            >
              <button
                onClick={() => setActiveStatus(stage.status)}
                className={cn(
                  "border-2 border-black p-3 min-w-[120px] nb-shadow-sm transition-all",
                  activeStatus === stage.status
                    ? "nb-shadow-green -translate-x-0.5 -translate-y-0.5 border-[#047857]"
                    : "bg-white hover:bg-gray-50",
                )}
              >
                <p className="text-xs font-black uppercase">{stage.status}</p>
                <p className="font-display font-black text-lg mt-1">
                  {stage.count}
                </p>
                <p className="text-xs text-[#047857] font-bold">
                  {formatCurrency(stage.value)}
                </p>
              </button>
              {i < pipeline.length - 1 && (
                <span className="text-gray-300 font-bold text-lg">›</span>
              )}
            </div>
          ))}
          <button
            onClick={() => setActiveStatus("ALL")}
            className={cn(
              "border-2 border-black p-3 nb-shadow-sm ml-2 shrink-0",
              activeStatus === "ALL" ? "bg-[#047857] text-white" : "bg-white",
            )}
          >
            <p className="text-xs font-black">ALL</p>
            <p className="font-display font-black text-lg">
              {mockLeads.length}
            </p>
          </button>
        </div>
      </div>

      {/* Leads table */}
      <div className="nb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Name / Company",
                  "Contact",
                  "Value",
                  "Source",
                  "Status",
                  "Next Follow-up",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {filtered.map((lead) => (
                <tr
                  key={lead._id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="font-bold">{lead.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {lead.company}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {lead.mobile}
                      </span>
                      <span className="text-xs flex items-center gap-1 text-muted-foreground">
                        <Mail className="w-3 h-3" /> {lead.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-black text-[#047857]">
                    {lead.value ? formatCurrency(lead.value) : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold">{lead.source}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "nb-badge text-xs",
                        statusColors[lead.status],
                      )}
                    >
                      {lead.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {lead.nextFollowUp ? (
                      <span className="flex items-center gap-1 text-[#F97316] font-bold">
                        <Clock className="w-3.5 h-3.5" />{" "}
                        {formatDate(lead.nextFollowUp)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button className="w-7 h-7 border-2 border-black flex items-center justify-center hover:bg-gray-50 nb-shadow-sm">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="bg-white border-2 border-black nb-shadow-lg max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-2 bg-[#047857] border-b-2 border-black" />
            <div className="p-6">
              <h2 className="font-display font-black text-xl mb-4">New Lead</h2>
              <div className="space-y-3">
                {[
                  {
                    label: "Full Name",
                    key: "name",
                    placeholder: "Rajesh Kumar",
                  },
                  {
                    label: "Company",
                    key: "company",
                    placeholder: "Acme Traders",
                  },
                  { label: "Mobile", key: "mobile", placeholder: "9876543210" },
                  {
                    label: "Email",
                    key: "email",
                    placeholder: "rajesh@acme.com",
                  },
                  {
                    label: "Deal Value (₹)",
                    key: "value",
                    placeholder: "500000",
                  },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1">
                      {f.label}
                    </label>
                    <input
                      value={(form as any)[f.key]}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, [f.key]: e.target.value }))
                      }
                      placeholder={f.placeholder}
                      className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 border-2 border-black font-bold text-sm nb-btn"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    toast.success("Lead added!");
                    setShowAdd(false);
                  }}
                  className="flex-1 py-2.5 bg-[#047857] text-white font-black text-sm nb-btn"
                >
                  Add Lead
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
