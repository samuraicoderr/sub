"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useOrganization, useCanViewAuditLogs } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import { InlineAlert } from "../../../auth/components/AuthUI";
import {
  ScrollText,
  RefreshCw,
  Lock,
  Search,
  Shield,
  User,
  UserPlus,
  UserX,
  Settings,
  KeyRound,
  Mail,
  FileText,
  AlertTriangle,
  Clock,
  Download,
  Calendar,
  Activity,
  X,
  History,
  ChevronRight,
  Users,
} from "lucide-react";
import { FrontendRoutes } from "@/lib/api/FrontendRoutes";
import SettingsQuickActions from "@/components/app/fragments/SettingsQuickAction";

// ─── Types ─────────────────────────────────────────────────────────

type AuditLog = {
  id: string;
  action: string;
  actor: string;
  actor_id?: string;
  target?: string;
  target_id?: string;
  details?: Record<string, any>;
  created_at: string;
  ip_address?: string;
  user_agent?: string;
};

type ActionType = "all" | "member" | "role" | "invitation" | "settings" | "security";
type SortDir = "asc" | "desc";

// ─── Action Icon Mapper ────────────────────────────────────────────

function ActionIcon({ action }: { action: string }) {
  const a = action.toLowerCase();
  if (a.includes("create") || a.includes("add")) return <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center"><UserPlus className="w-4 h-4 text-emerald-600" /></div>;
  if (a.includes("delete") || a.includes("remove") || a.includes("revoke")) return <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center"><UserX className="w-4 h-4 text-red-500" /></div>;
  if (a.includes("update") || a.includes("edit") || a.includes("change")) return <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"><Settings className="w-4 h-4 text-primary" /></div>;
  if (a.includes("role") || a.includes("permission")) return <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center"><KeyRound className="w-4 h-4 text-amber-600" /></div>;
  if (a.includes("invite") || a.includes("email")) return <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center"><Mail className="w-4 h-4 text-blue-500" /></div>;
  if (a.includes("login") || a.includes("auth") || a.includes("security")) return <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center"><Shield className="w-4 h-4 text-purple-500" /></div>;
  return <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center"><Activity className="w-4 h-4 text-gray-400" /></div>;
}

// ─── Action Category Badge ─────────────────────────────────────────

function ActionCategoryBadge({ action }: { action: string }) {
  const a = action.toLowerCase();
  if (a.includes("create") || a.includes("add")) return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-semibold uppercase tracking-wider border border-emerald-200">Created</span>;
  if (a.includes("delete") || a.includes("remove") || a.includes("revoke")) return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[10px] font-semibold uppercase tracking-wider border border-red-200">Deleted</span>;
  if (a.includes("update") || a.includes("edit") || a.includes("change")) return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold uppercase tracking-wider border border-primary/20">Updated</span>;
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-semibold uppercase tracking-wider border border-gray-200">Action</span>;
}

// ─── Empty State ───────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
        <ScrollText className="w-7 h-7 text-primary" />
      </div>
      <h3 className="text-[15px] font-semibold text-primary-bold mb-1.5">No audit logs yet</h3>
      <p className="text-[13px] text-gray-400 max-w-[280px] mb-6 leading-relaxed">
        Activity logs will appear here when team members perform actions in this organization.
      </p>
    </div>
  );
}

// ─── Skeleton Loader ───────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="flex items-start gap-4 px-5 py-4 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-gray-100 flex-shrink-0" />
      <div className="flex-1 space-y-2 pt-1">
        <div className="h-3.5 w-48 bg-gray-100 rounded" />
        <div className="h-2.5 w-32 bg-gray-100 rounded" />
      </div>
      <div className="h-5 w-16 bg-gray-100 rounded-full" />
      <div className="h-4 w-20 bg-gray-100 rounded" />
    </div>
  );
}

// ─── Log Detail Modal ──────────────────────────────────────────────

function LogDetailModal({ log, isOpen, onClose }: { log: AuditLog | null; isOpen: boolean; onClose: () => void }) {
  if (!isOpen || !log) return null;
  const formattedDate = log.created_at ? new Date(log.created_at).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <div className="flex items-center gap-3">
            <ActionIcon action={log.action} />
            <div>
              <h3 className="text-[15px] font-semibold text-primary-bold">Log Details</h3>
              <p className="text-[12px] text-gray-400">ID: {log.id.slice(0, 8)}...</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13px] font-medium text-primary-bold">{log.action}</div>
              <div className="text-[11px] text-gray-400 mt-0.5">Action type</div>
            </div>
            <ActionCategoryBadge action={log.action} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-gray-50/50 border border-gray-100">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1"><User className="w-3 h-3" />Actor</div>
              <div className="text-[13px] font-medium text-primary-bold">{log.actor}</div>
              {log.actor_id && <div className="text-[10px] text-gray-400 mt-0.5 font-mono">{log.actor_id.slice(0, 12)}...</div>}
            </div>
            <div className="p-3 rounded-xl bg-gray-50/50 border border-gray-100">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1"><Calendar className="w-3 h-3" />Timestamp</div>
              <div className="text-[13px] font-medium text-primary-bold">{formattedDate}</div>
            </div>
            {log.target && (
              <div className="p-3 rounded-xl bg-gray-50/50 border border-gray-100">
                <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1"><FileText className="w-3 h-3" />Target</div>
                <div className="text-[13px] font-medium text-primary-bold">{log.target}</div>
                {log.target_id && <div className="text-[10px] text-gray-400 mt-0.5 font-mono">{log.target_id.slice(0, 12)}...</div>}
              </div>
            )}
            {log.ip_address && (
              <div className="p-3 rounded-xl bg-gray-50/50 border border-gray-100">
                <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1"><Shield className="w-3 h-3" />IP Address</div>
                <div className="text-[13px] font-medium text-primary-bold font-mono">{log.ip_address}</div>
              </div>
            )}
          </div>

          {log.details && Object.keys(log.details).length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-2"><FileText className="w-3 h-3" />Details</div>
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 overflow-auto max-h-[200px]">
                <pre className="text-[11px] text-gray-600 font-mono leading-relaxed">{JSON.stringify(log.details, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end px-6 py-4 bg-gray-50/50 border-t border-gray-50">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-[13px] font-medium text-gray-500 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200">Close</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────

export default function AuditLogsPage() {
  const { activeOrganizationId } = useOrganization();
  const canView = useCanViewAuditLogs();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<ActionType>("all");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // ─── Data Loading ─────────────────────────────────────────────

  useEffect(() => {
    if (!activeOrganizationId || !canView) return;
    loadLogs();
  }, [activeOrganizationId, canView]);

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const data = await organizationService.getAuditLogs(activeOrganizationId!);
      setLogs(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "Failed to load audit logs");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Filtering & Sorting ────────────────────────────────────────

  useEffect(() => {
    let result = [...logs];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((l) => l.action.toLowerCase().includes(q) || l.actor.toLowerCase().includes(q) || (l.target || "").toLowerCase().includes(q));
    }
    if (actionFilter !== "all") {
      result = result.filter((l) => {
        const a = l.action.toLowerCase();
        switch (actionFilter) {
          case "member": return a.includes("member") || a.includes("user");
          case "role": return a.includes("role") || a.includes("permission");
          case "invitation": return a.includes("invite") || a.includes("invitation");
          case "settings": return a.includes("setting") || a.includes("config");
          case "security": return a.includes("login") || a.includes("auth") || a.includes("security");
          default: return true;
        }
      });
    }
    result.sort((a, b) => {
      const c = (a.created_at || "").localeCompare(b.created_at || "");
      return sortDir === "asc" ? c : -c;
    });
    setFilteredLogs(result);
  }, [logs, searchQuery, actionFilter, sortDir]);

  // ─── Helpers ────────────────────────────────────────────────────

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const openDetail = (log: AuditLog) => { setSelectedLog(log); setIsDetailOpen(true); };

  // ─── Stats ──────────────────────────────────────────────────────

  const stats = {
    total: logs.length,
    today: logs.filter((l) => { const d = new Date(l.created_at); return d.toDateString() === new Date().toDateString(); }).length,
    thisWeek: logs.filter((l) => { const d = new Date(l.created_at); return (new Date().getTime() - d.getTime()) < 7 * 86400000; }).length,
  };

  // ─── Render Guards ──────────────────────────────────────────────

  if (!activeOrganizationId) return <InlineAlert message="No active organization selected." />;
  if (!canView) return <InlineAlert message="You do not have permission to view audit logs." />;

  return (
    <div className="mx-auto">
      {/* ── Header Section ───────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h1 className="text-[28px] font-bold text-primary-bold cook-font-only tracking-tight">Audit Logs</h1>
            <p className="text-[13px] text-gray-400 mt-1">Track organization activity and security events</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={loadLogs} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 hover:text-primary hover:bg-primary/5 transition-all duration-200" title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button onClick={() => { const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `audit-logs-${activeOrganizationId}.json`; a.click(); URL.revokeObjectURL(url); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-100 text-[13px] font-medium text-primary-bold hover:border-primary/30 hover:shadow-sm hover:text-primary transition-all duration-300">
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {[
            { label: "Total Events", value: stats.total, icon: ScrollText, color: "text-primary" },
            { label: "Today", value: stats.today, icon: Clock, color: "text-emerald-500" },
            { label: "This Week", value: stats.thisWeek, icon: Activity, color: "text-amber-500" },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-gray-100 hover:border-primary/20 hover:shadow-sm transition-all duration-300">
              <div className={stat.color}><stat.icon className="w-4 h-4" /></div>
              <div>
                <div className="text-[18px] font-bold text-primary-bold leading-none">{stat.value}</div>
                <div className="text-[11px] text-gray-400 mt-0.5">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quick Actions Bar ────────────────────────────────────── */}
      <SettingsQuickActions />

      {/* ── Error Alert ──────────────────────────────────────────── */}
      {error && <div className="mb-4"><InlineAlert message={error} /></div>}

      {/* ── Main Content Area ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-50">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
              <input type="text" placeholder="Search actions, actors..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-[240px] h-9 pl-9 pr-3 rounded-lg bg-gray-50 border-0 text-[13px] text-primary-bold placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all duration-200" />
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-gray-50">
              {[{ value: "all" as ActionType, label: "All" }, { value: "member" as ActionType, label: "Members" }, { value: "role" as ActionType, label: "Roles" }, { value: "invitation" as ActionType, label: "Invites" }, { value: "security" as ActionType, label: "Security" }].map((f) => (
                <button key={f.value} onClick={() => setActionFilter(f.value)} className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200 ${actionFilter === f.value ? "bg-white text-primary shadow-sm" : "text-gray-400 hover:text-gray-600"}`}>{f.label}</button>
              ))}
            </div>
          </div>
          <button onClick={() => setSortDir(sortDir === "asc" ? "desc" : "asc")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 hover:text-primary hover:bg-primary/5 transition-all duration-200">
            <Clock className="w-3.5 h-3.5" />
            {sortDir === "desc" ? "Newest first" : "Oldest first"}
          </button>
        </div>

        {/* Content */}
        <div className="min-h-[300px]">
          {isLoading ? (
            <div className="divide-y divide-gray-50">{[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}</div>
          ) : filteredLogs.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredLogs.map((log) => {
                const relativeTime = formatRelativeTime(log.created_at);
                const fullDate = new Date(log.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
                return (
                  <div key={log.id} onClick={() => openDetail(log)} className="group flex items-start gap-4 px-5 py-4 hover:bg-gray-50/60 cursor-pointer transition-colors duration-200">
                    <div className="flex-shrink-0 mt-0.5"><ActionIcon action={log.action} /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[13px] font-medium text-primary-bold">{log.action}</span>
                        <ActionCategoryBadge action={log.action} />
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-gray-400">
                        <span className="font-medium text-gray-500">{log.actor}</span>
                        <span>•</span>
                        <span>{fullDate}</span>
                        {log.target && <><span>•</span><span className="truncate max-w-[150px]">{log.target}</span></>}
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-[11px] text-gray-400 font-medium">{relativeTime}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLoading && filteredLogs.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-50 bg-gray-50/30">
            <span className="text-[11px] text-gray-400">Showing {filteredLogs.length} of {logs.length} event{logs.length !== 1 ? "s" : ""}</span>
            {(searchQuery || actionFilter !== "all") && <button onClick={() => { setSearchQuery(""); setActionFilter("all"); }} className="text-[11px] text-primary hover:underline">Clear filters</button>}
          </div>
        )}
      </div>

      {/* ── Log Detail Modal ─────────────────────────────────────── */}
      <LogDetailModal log={selectedLog} isOpen={isDetailOpen} onClose={() => { setIsDetailOpen(false); setSelectedLog(null); }} />
    </div>
  );
}