"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  useOrganization,
  useCanManageInvitations,
} from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import {
  InlineAlert,
  PrimaryButton,
  GhostButton,
} from "../../../auth/components/AuthUI";
import InviteModal from "@/components/app/fragments/InviteModal";
import {
  Mail,
  Users,
  Plus,
  Copy,
  Link2,
  Clock,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Search,
  Filter,
  ArrowUpDown,
  Send,
  Trash2,
  RefreshCw,
  Shield,
  UserPlus,
  ChevronRight,
  Sparkles,
  KeyRound,
  History,
} from "lucide-react";
import SettingsQuickActions from "@/components/app/fragments/SettingsQuickAction";
import FrontendRoutes from "@/lib/api/FrontendRoutes";

// ─── Types ─────────────────────────────────────────────────────────

type Invitation = {
  id: string;
  email: string;
  role_name?: string;
  role?: string;
  status: "pending" | "accepted" | "expired";
  created_at: string;
  expires_at?: string;
};

type SortField = "email" | "role" | "status" | "created";
type SortDir = "asc" | "desc";

// ─── Status Badge Component ────────────────────────────────────────

function StatusBadge({ status }: { status: Invitation["status"] }) {
  const styles = {
    pending: "bg-primary/10 text-primary border-primary/20",
    accepted: "bg-emerald-50 text-emerald-600 border-emerald-200",
    expired: "bg-gray-100 text-gray-500 border-gray-200",
  };

  const icons = {
    pending: <Clock className="w-3 h-3" />,
    accepted: <CheckCircle2 className="w-3 h-3" />,
    expired: <XCircle className="w-3 h-3" />,
  };

  const labels = {
    pending: "Pending",
    accepted: "Accepted",
    expired: "Expired",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider border ${styles[status]}`}
    >
      {icons[status]}
      {labels[status]}
    </span>
  );
}

// ─── Role Badge Component ──────────────────────────────────────────

function RoleBadge({ role }: { role?: string }) {
  const normalized = (role || "member").toLowerCase();
  const isAdmin = normalized.includes("admin") || normalized.includes("owner");

  return (
    <span
      className={`inline-flex items-center gap-1 text-[12px] font-medium ${isAdmin ? "text-primary" : "text-gray-500"}`}
    >
      <Shield className="w-3 h-3" />
      {role || "Member"}
    </span>
  );
}

// ─── Empty State ───────────────────────────────────────────────────

function EmptyState({ onInvite }: { onInvite: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
        <Mail className="w-7 h-7 text-primary" />
      </div>
      <h3 className="text-[15px] font-semibold text-primary-bold mb-1.5">
        No pending invitations
      </h3>
      <p className="text-[13px] text-gray-400 max-w-[280px] mb-6 leading-relaxed">
        Invite team members to collaborate. They'll receive an email with a
        secure link to join.
      </p>
      <button
        onClick={onInvite}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] transition-all duration-300"
      >
        <UserPlus className="w-4 h-4" />
        Invite your first member
      </button>
    </div>
  );
}

// ─── Skeleton Loader ───────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4 animate-pulse">
      <div className="w-9 h-9 rounded-full bg-gray-100" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-32 bg-gray-100 rounded" />
        <div className="h-2.5 w-20 bg-gray-100 rounded" />
      </div>
      <div className="h-5 w-16 bg-gray-100 rounded-full" />
      <div className="h-5 w-20 bg-gray-100 rounded-full" />
      <div className="h-8 w-20 bg-gray-100 rounded-lg" />
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────

export default function InvitationsPage() {
  const { activeOrganizationId } = useOrganization();
  const canManage = useCanManageInvitations();
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [rolesList, setRolesList] = useState<any[]>([]);
  const [filteredInvites, setFilteredInvites] = useState<Invitation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "accepted" | "expired"
  >("all");
  const [sortField, setSortField] = useState<SortField>("created");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // ─── Data Loading ───────────────────────────────────────────────

  useEffect(() => {
    if (!activeOrganizationId) return;
    loadInvites();
    loadRoles();
  }, [activeOrganizationId]);

  const loadInvites = async () => {
    setIsLoading(true);
    try {
      const data = await organizationService.invitations(activeOrganizationId!);
      // Normalize data with status
      const normalized = data.map((inv: any) => ({
        ...inv,
        status: inv.status || "pending",
      }));
      setInvites(normalized);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "Failed to load invitations");
    } finally {
      setIsLoading(false);
    }
  };

  const loadRoles = async () => {
    try {
      const data = await organizationService.roles(activeOrganizationId!);
      setRolesList(data || []);
    } catch (err: any) {
      // non-fatal for invites UI, but log
      console.warn("Failed to load roles", err);
    }
  };

  // ─── Filtering & Sorting ────────────────────────────────────────

  useEffect(() => {
    let result = [...invites];

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (inv) =>
          inv.email.toLowerCase().includes(q) ||
          (inv.role_name || inv.role || "").toLowerCase().includes(q),
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      result = result.filter((inv) => inv.status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "email":
          comparison = a.email.localeCompare(b.email);
          break;
        case "role":
          comparison = (a.role_name || a.role || "").localeCompare(
            b.role_name || b.role || "",
          );
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "created":
        default:
          comparison = (a.created_at || "").localeCompare(b.created_at || "");
          break;
      }
      return sortDir === "asc" ? comparison : -comparison;
    });

    setFilteredInvites(result);
  }, [invites, searchQuery, statusFilter, sortField, sortDir]);

  // ─── Actions ────────────────────────────────────────────────────

  const handleSendInvites = async (emails: string[]) => {
    if (!activeOrganizationId) return;

    // Ensure we have roles loaded; attempt to load if empty
    if (!rolesList || rolesList.length === 0) {
      await loadRoles();
    }

    // Prefer role with type 'member', otherwise fallback to first role
    const memberRole = (rolesList || []).find(
      (r: any) =>
        r.role_type === "member" || (r.name || "").toLowerCase() === "member",
    );
    const fallback = (rolesList && rolesList[0]) || null;
    const roleIdToUse =
      (memberRole && memberRole.id) || (fallback && fallback.id) || null;

    if (!roleIdToUse) {
      throw new Error("No organization role available to assign to invitation");
    }

    try {
      await Promise.all(
        emails.map((email) => {
          const payload: any = { email, role_id: roleIdToUse };
          return organizationService.createInvitation(
            activeOrganizationId!,
            payload,
          );
        }),
      );
      await loadInvites();
    } catch (err) {
      throw err;
    }
  };

  const handleCopyLink = async () => {
    if (!activeOrganizationId) throw new Error("No active organization");
    const url = `${window.location.origin}/invite?org=${activeOrganizationId}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleResend = async (invId: string) => {
    setActionLoading(invId);
    try {
      await organizationService.resendInvitation(activeOrganizationId!, invId);
      await loadInvites();
    } catch (err: any) {
      setError(err?.message || "Failed to resend invitation");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevoke = async (invId: string) => {
    setActionLoading(invId);
    try {
      await organizationService.revokeInvitation(activeOrganizationId!, invId);
      await loadInvites();
    } catch (err: any) {
      setError(err?.message || "Failed to revoke invitation");
    } finally {
      setActionLoading(null);
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  // ─── Stats ──────────────────────────────────────────────────────

  const stats = {
    total: invites.length,
    pending: invites.filter((i) => i.status === "pending").length,
    accepted: invites.filter((i) => i.status === "accepted").length,
    expired: invites.filter((i) => i.status === "expired").length,
  };

  // ─── Render ─────────────────────────────────────────────────────

  if (!activeOrganizationId) {
    return <InlineAlert message="No active organization selected." />;
  }

  return (
    <div className="mx-auto">
      {/* ── Header Section ───────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h1 className="text-[28px] font-bold text-primary-bold cook-font-only tracking-tight">
              Team Invitations
            </h1>
            <p className="text-[13px] text-gray-400 mt-1">
              Manage who has access to your workspace
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={loadInvites}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 hover:text-primary hover:bg-primary/5 transition-all duration-200"
              title="Refresh"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              onClick={() => setIsInviteOpen(true)}
              disabled={!canManage}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
            >
              <Plus className="w-4 h-4" />
              Invite Member
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-3 mt-6">
          {[
            {
              label: "Total",
              value: stats.total,
              icon: Users,
              color: "text-primary",
            },
            {
              label: "Pending",
              value: stats.pending,
              icon: Clock,
              color: "text-amber-500",
            },
            {
              label: "Accepted",
              value: stats.accepted,
              icon: CheckCircle2,
              color: "text-emerald-500",
            },
            {
              label: "Expired",
              value: stats.expired,
              icon: XCircle,
              color: "text-gray-400",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-gray-100 hover:border-primary/20 hover:shadow-sm transition-all duration-300"
            >
              <div className={`${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[18px] font-bold text-primary-bold leading-none">
                  {stat.value}
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  {stat.label}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quick Actions Bar ────────────────────────────────────── */}
      <SettingsQuickActions />

      {/* ── Error Alert ──────────────────────────────────────────── */}
      {error && (
        <div className="mb-4">
          <InlineAlert message={error} />
        </div>
      )}

      {/* ── Main Content Area ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-50">
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
              <input
                type="text"
                placeholder="Search by email or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[240px] h-9 pl-9 pr-3 rounded-lg bg-gray-50 border-0 text-[13px] text-primary-bold placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all duration-200"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-gray-50">
              {(["all", "pending", "accepted", "expired"] as const).map(
                (status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-medium capitalize transition-all duration-200 ${
                      statusFilter === status
                        ? "bg-white text-primary shadow-sm"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {status}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Copy Link Button */}
          <button
            onClick={handleCopyLink}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium transition-all duration-200 ${
              copiedLink
                ? "bg-emerald-50 text-emerald-600"
                : "text-gray-400 hover:text-primary hover:bg-primary/5"
            }`}
          >
            {copiedLink ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                Copy invite link
              </>
            )}
          </button>
        </div>

        {/* Table Header */}
        {filteredInvites.length > 0 && (
          <div className="grid grid-cols-[1fr_120px_100px_140px] gap-4 px-5 py-2.5 bg-gray-50/50 border-b border-gray-50">
            {[
              { field: "email" as SortField, label: "Member" },
              { field: "role" as SortField, label: "Role" },
              { field: "status" as SortField, label: "Status" },
              { field: "created" as SortField, label: "Invited" },
            ].map((col) => (
              <button
                key={col.field}
                onClick={() => toggleSort(col.field)}
                className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400 hover:text-primary transition-colors text-left"
              >
                {col.label}
                <ArrowUpDown
                  className={`w-3 h-3 transition-colors ${
                    sortField === col.field ? "text-primary" : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="min-h-[300px]">
          {isLoading ? (
            <div className="divide-y divide-gray-50">
              {[...Array(5)].map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : filteredInvites.length === 0 ? (
            <EmptyState onInvite={() => setIsInviteOpen(true)} />
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredInvites.map((inv) => {
                const isProcessing = actionLoading === inv.id;
                const initials = inv.email
                  .split("@")[0]
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={inv.id}
                    className="group grid grid-cols-[1fr_120px_100px_140px] gap-4 px-5 py-3.5 items-center hover:bg-gray-50/60 transition-colors duration-200"
                  >
                    {/* Member */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-[11px] font-bold text-primary">
                          {initials}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-primary-bold truncate">
                          {inv.email}
                        </div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {inv.email}
                        </div>
                      </div>
                    </div>

                    {/* Role */}
                    <div>
                      <RoleBadge role={inv.role_name || inv.role} />
                    </div>

                    {/* Status */}
                    <div>
                      <StatusBadge status={inv.status} />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1">
                      {inv.status === "pending" && (
                        <button
                          onClick={() => handleResend(inv.id)}
                          disabled={!canManage || isProcessing}
                          className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 disabled:opacity-40 transition-all duration-200"
                          title="Resend invitation"
                        >
                          <Send
                            className={`w-3.5 h-3.5 ${isProcessing ? "animate-pulse" : ""}`}
                          />
                        </button>
                      )}
                      <button
                        onClick={() => handleRevoke(inv.id)}
                        disabled={!canManage || isProcessing}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-40 transition-all duration-200"
                        title="Revoke invitation"
                      >
                        <Trash2
                          className={`w-3.5 h-3.5 ${isProcessing ? "animate-pulse" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLoading && filteredInvites.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-50 bg-gray-50/30">
            <span className="text-[11px] text-gray-400">
              Showing {filteredInvites.length} of {invites.length} invitation
              {invites.length !== 1 ? "s" : ""}
            </span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-[11px] text-primary hover:underline"
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Invite Modal ─────────────────────────────────────────── */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        teamName="Team"
        onSendInvites={handleSendInvites}
        onCopyLink={handleCopyLink}
      />
    </div>
  );
}
