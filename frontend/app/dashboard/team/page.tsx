"use client";

import React, { useEffect, useState } from "react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import { InlineAlert } from "../../auth/components/AuthUI";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import Link from "next/link";
import {
  Users,
  RefreshCw,
  Lock,
  Shield,
  Crown,
  X,
  AlertTriangle,
  Search,
  Mail,
  UserCheck,
  ChevronRight,
  UserX,
  UserPlus,
  Settings2,
  KeyRound,
  History,
} from "lucide-react";
import SettingsQuickActions from "@/components/app/fragments/SettingsQuickAction";

// ─── Types ─────────────────────────────────────────────────────────

type Member = {
  id: string;
  user?: {
    username?: string;
    email?: string;
    avatar_url?: string;
  };
  // The backend may return `role` as either a string id or a full role object
  role?: string | {
    id: string;
    name: string;
    is_system?: boolean;
  };
  joined_at?: string;
};

type Role = {
  id: string;
  name: string;
  is_system: boolean;
};

type SortField = "name" | "role" | "joined";
type SortDir = "asc" | "desc";

// ─── Member Avatar ─────────────────────────────────────────────────

function MemberAvatar({ member }: { member: Member }) {
  const name = member.user?.username || member.user?.email || "?";
  const initials = name.slice(0, 2).toUpperCase();
  const roleName = typeof member.role === "string" ? member.role : member.role?.name || "";
  const isOwner = roleName.toLowerCase().includes("owner");

  return (
    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
      isOwner ? "bg-amber-100 text-amber-600" : "bg-primary/10 text-primary"
    }`}>
      {isOwner ? <Crown className="w-4 h-4" /> : <span className="text-[11px] font-bold">{initials}</span>}
    </div>
  );
}

// ─── Role Badge ────────────────────────────────────────────────────

function RoleBadge({ role }: { role?: Member["role"] }) {
  if (!role) return <span className="text-[11px] text-gray-400">No role</span>;
  const roleName = typeof role === "string" ? role : role.name || "";
  const isOwner = roleName.toLowerCase().includes("owner");
  const isAdmin = roleName.toLowerCase().includes("admin");
  const isSystem = typeof role !== "string" && Boolean((role as any).is_system);

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
      isOwner ? "bg-amber-50 text-amber-600 border-amber-200" :
      isAdmin ? "bg-primary/10 text-primary border-primary/20" :
      isSystem ? "bg-gray-100 text-gray-500 border-gray-200" :
      "bg-emerald-50 text-emerald-600 border-emerald-200"
    }`}>
      {isOwner && <Crown className="w-2.5 h-2.5" />}
      {isAdmin && <Shield className="w-2.5 h-2.5" />}
      {!isOwner && !isAdmin && <UserCheck className="w-2.5 h-2.5" />}
      {roleName}
    </span>
  );
}

// ─── Empty State ───────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
        <Users className="w-7 h-7 text-primary" />
      </div>
      <h3 className="text-[15px] font-semibold text-primary-bold mb-1.5">No team members yet</h3>
      <p className="text-[13px] text-gray-400 max-w-[280px] mb-6 leading-relaxed">
        Invite team members to collaborate. Manage their roles and permissions from one place.
      </p>
      <Link
        href={FrontendRoutes.dashboardRoutes.invitations}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] transition-all duration-300"
      >
        <Mail className="w-4 h-4" />
        Invite members
      </Link>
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
        <div className="h-2.5 w-24 bg-gray-100 rounded" />
      </div>
      <div className="h-5 w-16 bg-gray-100 rounded-full" />
      <div className="h-5 w-20 bg-gray-100 rounded-full" />
      <div className="h-8 w-16 bg-gray-100 rounded-lg" />
    </div>
  );
}

// ─── Remove Confirmation Modal ─────────────────────────────────────

function RemoveConfirmModal({ member, onConfirm, onCancel, isRemoving }: {
  member: Member; onConfirm: () => void; onCancel: () => void; isRemoving: boolean;
}) {
  const name = member.user?.username || member.user?.email || "this member";
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <UserX className="w-6 h-6 text-red-500" />
        </div>
        <h3 className="text-[16px] font-semibold text-primary-bold text-center mb-2">Remove Member</h3>
        <p className="text-[13px] text-gray-400 text-center mb-6 leading-relaxed">
          Are you sure you want to remove <span className="font-medium text-primary-bold">"{name}"</span> from this organization? They will lose all access immediately.
        </p>
        <div className="flex items-center gap-3">
          <button onClick={onCancel} disabled={isRemoving} className="flex-1 h-10 rounded-xl border border-gray-200 text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-all duration-200">Cancel</button>
          <button onClick={onConfirm} disabled={isRemoving} className="flex-1 h-10 rounded-xl bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 active:scale-[0.98] transition-all duration-200 disabled:opacity-50">
            {isRemoving ? "Removing..." : "Remove Member"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Member Editor Modal ──────────────────────────────────────────

function MemberEditorModal({ member, roles, isOpen, onClose, onSave, onRemove, saving, error }: {
  member: Member | null; roles: Role[]; isOpen: boolean; onClose: () => void;
  onSave: (roleId: string) => void; onRemove: () => void; saving: boolean; error: string | null;
}) {
  const [selectedRoleId, setSelectedRoleId] = useState(member?.role?.id || "");
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  useEffect(() => {
    const memberRoleId = typeof member?.role === 'string' ? member?.role : member?.role?.id || "";
    setSelectedRoleId(memberRoleId);
    setShowRemoveConfirm(false);
  }, [member, isOpen]);

  if (!isOpen || !member) return null;

  const name = member.user?.username || member.user?.email || "Member";
  const email = member.user?.email || "";
  const currentMemberRoleId = typeof member.role === 'string' ? member.role : member.role?.id || '';

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
        <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
        <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
            <div className="flex items-center gap-3">
              <MemberAvatar member={member} />
              <div>
                <h3 className="text-[15px] font-semibold text-primary-bold">Edit Member</h3>
                <p className="text-[12px] text-gray-400 truncate max-w-[200px]">{email}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-5">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-100">
                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-[12px] text-red-600 leading-relaxed">{error}</p>
              </div>
            )}

            {/* Member Info Card */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/50 border border-gray-100">
              <MemberAvatar member={member} />
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-primary-bold truncate">{name}</div>
                <div className="text-[11px] text-gray-400 truncate">{email}</div>
              </div>
              <div className="ml-auto"><RoleBadge role={member.role} /></div>
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-[13px] font-medium text-primary mb-2">Assign Role</label>
              <div className="space-y-2">
                {roles.map((role) => (
                  <button
                    key={role.id}
                    onClick={() => setSelectedRoleId(role.id)}
                    disabled={saving}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                      selectedRoleId === role.id
                        ? "bg-primary/10 border-2 border-primary/30"
                        : "bg-gray-50 border-2 border-transparent hover:bg-gray-100"
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${role.is_system ? "bg-gray-100" : "bg-primary/10"}`}>
                      {role.name.toLowerCase().includes("owner") ? <Crown className="w-3.5 h-3.5 text-amber-500" /> :
                       role.name.toLowerCase().includes("admin") ? <Shield className="w-3.5 h-3.5 text-primary" /> :
                       <UserCheck className="w-3.5 h-3.5 text-gray-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-primary-bold">{role.name}</div>
                      <div className="text-[11px] text-gray-400">{role.is_system ? "System role" : "Custom role"}</div>
                    </div>
                    {selectedRoleId === role.id && (
                      <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Danger Zone */}
            <div className="pt-4 border-t border-gray-100">
              <button
                onClick={() => setShowRemoveConfirm(true)}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-red-200 text-red-600 text-[13px] font-medium hover:bg-red-50 transition-all duration-200"
              >
                <UserX className="w-4 h-4" />
                Remove from organization
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50/50 border-t border-gray-50">
            <button onClick={onClose} disabled={saving} className="px-5 py-2.5 rounded-xl text-[13px] font-medium text-gray-500 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200">Cancel</button>
            <button
              onClick={() => onSave(selectedRoleId)}
              disabled={saving || !selectedRoleId || selectedRoleId === currentMemberRoleId}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-[13px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300"
            >
              {saving ? <span className="flex items-center gap-2"><RefreshCw className="w-3.5 h-3.5 animate-spin" />Saving...</span> : "Update Role"}
            </button>
          </div>
        </div>
      </div>

      {showRemoveConfirm && (
        <RemoveConfirmModal
          member={member}
          onConfirm={() => { onRemove(); setShowRemoveConfirm(false); }}
          onCancel={() => setShowRemoveConfirm(false)}
          isRemoving={saving}
        />
      )}
    </>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────

export default function TeamPage() {
  const { activeOrganizationId, canManageMembers } = useOrganization();
  const [members, setMembers] = useState<Member[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  // ─── Data Loading ─────────────────────────────────────────────

  useEffect(() => {
    if (!activeOrganizationId) return;
    loadMembers();
  }, [activeOrganizationId]);

  const loadMembers = async () => {
    setIsLoading(true);
    try {
      const data = await organizationService.organizationMemberships(activeOrganizationId!);
      setMembers(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "Failed to load members");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Filtering & Sorting ────────────────────────────────────────

  useEffect(() => {
    let result = [...members];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((m) =>
        (m.user?.username || "").toLowerCase().includes(q) ||
        (m.user?.email || "").toLowerCase().includes(q) ||
        (m.role?.name || "").toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name": comparison = (a.user?.username || a.user?.email || "").localeCompare(b.user?.username || b.user?.email || ""); break;
        case "role": comparison = (a.role?.name || "").localeCompare(b.role?.name || ""); break;
        case "joined": comparison = (a.joined_at || "").localeCompare(b.joined_at || ""); break;
      }
      return sortDir === "asc" ? comparison : -comparison;
    });
    setFilteredMembers(result);
  }, [members, searchQuery, sortField, sortDir]);

  // ─── Actions ────────────────────────────────────────────────────

  const openEditor = async (member: Member) => {
    setSelectedMember(member);
    setIsEditorOpen(true);
    setError(null);
    if (!activeOrganizationId) return;
    try {
      const r = await organizationService.roles(activeOrganizationId);
      setRoles(r);
    } catch (_) { setRoles([]); }
  };

  const handleSave = async (roleId: string) => {
    if (!activeOrganizationId || !selectedMember) return;
    setSaving(true);
    try {
      await organizationService.updateMembership(activeOrganizationId, selectedMember.id, { role: roleId });
      setIsEditorOpen(false);
      setSelectedMember(null);
      await loadMembers();
    } catch (err: any) {
      setError(err?.message || "Failed to update member");
    } finally { setSaving(false); }
  };

  const handleRemove = async () => {
    if (!activeOrganizationId || !selectedMember) return;
    setSaving(true);
    try {
      await organizationService.removeMembership(activeOrganizationId, selectedMember.id);
      setIsEditorOpen(false);
      setSelectedMember(null);
      await loadMembers();
    } catch (err: any) {
      setError(err?.message || "Failed to remove member");
    } finally { setSaving(false); }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  // ─── Stats ──────────────────────────────────────────────────────

  const stats = {
    total: members.length,
    admins: members.filter((m) => (m.role?.name || "").toLowerCase().includes("admin") || (m.role?.name || "").toLowerCase().includes("owner")).length,
    members: members.filter((m) => !(m.role?.name || "").toLowerCase().includes("admin") && !(m.role?.name || "").toLowerCase().includes("owner")).length,
  };

  // ─── Render ─────────────────────────────────────────────────────

  if (!activeOrganizationId) return <InlineAlert message="No active organization selected." />;

  return (
    <div className="mx-auto">
      {/* ── Header Section ───────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h1 className="text-[28px] font-bold text-primary-bold cook-font-only tracking-tight">Team Members</h1>
            <p className="text-[13px] text-gray-400 mt-1">Manage members, roles, and access permissions</p>
          </div>
          <button
            onClick={loadMembers}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 hover:text-primary hover:bg-primary/5 transition-all duration-200"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {[
            { label: "Total Members", value: stats.total, icon: Users, color: "text-primary" },
            { label: "Admins", value: stats.admins, icon: Shield, color: "text-amber-500" },
            { label: "Members", value: stats.members, icon: UserCheck, color: "text-emerald-500" },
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

      {/* ── Error Alert ──────────────────────────────────────────── */}
      {error && !isEditorOpen && <div className="mb-4"><InlineAlert message={error} /></div>}

      {/* ── Quick Actions Bar ────────────────────────────────────── */}
      {/* <div className="flex items-center gap-3 mb-4">
        <Link
          href={FrontendRoutes.dashboardRoutes.teams}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-gray-100 text-[13px] font-medium text-primary-bold transition-all duration-300"
        >
          <Users className="w-3.5 h-3.5" />
          <span className="hidden md:inline-flex">
            Teams
          </span>
            <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
        </Link>
        <Link
          href={FrontendRoutes.dashboardRoutes.invitations}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-100 text-[13px] font-medium text-primary-bold hover:border-primary/30 hover:shadow-sm hover:text-primary transition-all duration-300"
        >
          <Mail className="w-3.5 h-3.5" />
          <span className="hidden md:inline-flex">
            Invitations
          </span>
          <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
        </Link>
        <Link
          href={FrontendRoutes.dashboardRoutes.roles}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-100 text-[13px] font-medium text-primary-bold hover:border-primary/30 hover:shadow-sm hover:text-primary transition-all duration-300"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span className="hidden md:inline-flex">
            Roles & Permissions
          </span>
          <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
        </Link>
        <Link
          href={FrontendRoutes.dashboardRoutes.auditLogs}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-100 text-[13px] font-medium text-primary-bold hover:border-primary/30 hover:shadow-sm hover:text-primary transition-all duration-300"
        >
          <History className="w-3.5 h-3.5" />
          <span className="hidden md:inline-flex">
            Activities
          </span>
          <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
        </Link>
        <Link
          href={FrontendRoutes.dashboardRoutes.invitations}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] transition-all duration-300 ml-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Invite Member
        </Link>
      </div> */}
      <SettingsQuickActions />

      {/* ── Main Content Area ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[280px] h-9 pl-9 pr-3 rounded-lg bg-gray-50 border-0 text-[13px] text-primary-bold placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all duration-200"
            />
          </div>
          {!canManageMembers && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 bg-gray-50 px-3 py-1.5 rounded-lg">
              <Lock className="w-3 h-3" />
              Read only
            </span>
          )}
        </div>

        {/* Table Header */}
        {filteredMembers.length > 0 && (
          <div className="grid grid-cols-[1fr_120px_100px_80px] gap-4 px-5 py-2.5 bg-gray-50/50 border-b border-gray-50">
            {[
              { field: "name" as SortField, label: "Member" },
              { field: "role" as SortField, label: "Role" },
              { field: "joined" as SortField, label: "Joined" },
              { field: "name" as SortField, label: "" },
            ].map((col, idx) => (
              <button
                key={idx}
                onClick={() => col.label && toggleSort(col.field)}
                className={`flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400 hover:text-primary transition-colors text-left ${col.label === "" ? "justify-end" : ""}`}
              >
                {col.label}
                {col.label && (
                  <svg className={`w-3 h-3 transition-colors ${sortField === col.field ? "text-primary" : "text-gray-300"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M7 15l5 5 5-5M7 9l5-5 5 5" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="min-h-[300px]">
          {isLoading ? (
            <div className="divide-y divide-gray-50">
              {[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : filteredMembers.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredMembers.map((member) => {
                const name = member.user?.username || member.user?.email || "Unknown";
                const email = member.user?.email || "";
                const joinedDate = member.joined_at
                  ? new Date(member.joined_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                  : "—";

                return (
                  <div key={member.id} className="group grid grid-cols-[1fr_120px_100px_80px] gap-4 px-5 py-3.5 items-center hover:bg-gray-50/60 transition-colors duration-200">
                    {/* Member Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar member={member} />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-primary-bold truncate">{name}</div>
                        <div className="text-[11px] text-gray-400 truncate">{email}</div>
                      </div>
                    </div>

                    {/* Role */}
                    <div><RoleBadge role={member.role} /></div>

                    {/* Joined Date */}
                    <div className="text-[12px] text-gray-400">{joinedDate}</div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1">
                      {canManageMembers ? (
                        <button
                          onClick={() => openEditor(member)}
                          className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-all duration-200"
                          title="Edit member"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-300">View only</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLoading && filteredMembers.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-50 bg-gray-50/30">
            <span className="text-[11px] text-gray-400">
              Showing {filteredMembers.length} of {members.length} member{members.length !== 1 ? "s" : ""}
            </span>
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-[11px] text-primary hover:underline">Clear search</button>
            )}
          </div>
        )}
      </div>

      {/* ── Member Editor Modal ──────────────────────────────────── */}
      <MemberEditorModal
        member={selectedMember}
        roles={roles}
        isOpen={isEditorOpen}
        onClose={() => { setIsEditorOpen(false); setSelectedMember(null); setError(null); }}
        onSave={handleSave}
        onRemove={handleRemove}
        saving={saving}
        error={error}
      />
    </div>
  );
}