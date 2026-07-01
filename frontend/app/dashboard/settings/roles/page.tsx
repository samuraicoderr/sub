"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  useOrganization,
  useCanManageRoles,
} from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import { InlineAlert } from "../../../auth/components/AuthUI";
import {
  Shield,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Lock,
  Users,
  Crown,
  X,
  AlertTriangle,
  Sparkles,
  Search,
  Layers,
  ChevronRight,
  KeyRound,
  History,
  UserPlus,
  Mail,
} from "lucide-react";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import SettingsQuickActions from "@/components/app/fragments/SettingsQuickAction";

// ─── Types ─────────────────────────────────────────────────────────

type Role = {
  id: string;
  name: string;
  is_system: boolean;
  member_count?: number;
  permissions?: string[];
  created_at?: string;
};

type SortField = "name" | "type" | "members";
type SortDir = "asc" | "desc";

// ─── Role Icon Helper ──────────────────────────────────────────────

function RoleIcon({ name, isSystem }: { name: string; isSystem: boolean }) {
  const normalized = name.toLowerCase();
  if (isSystem) {
    if (normalized.includes("owner") || normalized.includes("admin")) {
      return <Crown className="w-4 h-4 text-amber-500" />;
    }
    if (normalized.includes("member") || normalized.includes("user")) {
      return <Users className="w-4 h-4 text-primary" />;
    }
    return <Lock className="w-4 h-4 text-gray-400" />;
  }
  return <Shield className="w-4 h-4 text-primary" />;
}

// ─── Role Type Badge ───────────────────────────────────────────────

function RoleTypeBadge({ isSystem }: { isSystem: boolean }) {
  if (isSystem) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-semibold uppercase tracking-wider border border-gray-200">
        <Lock className="w-2.5 h-2.5" />
        System
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold uppercase tracking-wider border border-primary/15">
      <Sparkles className="w-2.5 h-2.5" />
      Custom
    </span>
  );
}

// ─── Empty State ───────────────────────────────────────────────────

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
        <Layers className="w-7 h-7 text-primary" />
      </div>
      <h3 className="text-[15px] font-semibold text-primary-bold mb-1.5">
        No custom roles yet
      </h3>
      <p className="text-[13px] text-gray-400 max-w-[280px] mb-6 leading-relaxed">
        Create custom roles to fine-tune permissions for your team members
        beyond the default system roles.
      </p>
      <button
        onClick={onCreate}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] transition-all duration-300"
      >
        <Plus className="w-4 h-4" />
        Create your first role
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
        <div className="h-3.5 w-28 bg-gray-100 rounded" />
        <div className="h-2.5 w-16 bg-gray-100 rounded" />
      </div>
      <div className="h-5 w-14 bg-gray-100 rounded-full" />
      <div className="h-5 w-12 bg-gray-100 rounded-full" />
      <div className="h-8 w-16 bg-gray-100 rounded-lg" />
    </div>
  );
}

// ─── Delete Confirmation Modal ─────────────────────────────────────

function DeleteConfirmModal({
  role,
  onConfirm,
  onCancel,
  isDeleting,
}: {
  role: Role;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6 text-red-500" />
        </div>
        <h3 className="text-[16px] font-semibold text-primary-bold text-center mb-2">
          Delete Role
        </h3>
        <p className="text-[13px] text-gray-400 text-center mb-6 leading-relaxed">
          Are you sure you want to delete{" "}
          <span className="font-medium text-primary-bold">"{role.name}"</span>?
          This action cannot be undone and may affect members currently assigned
          to this role.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 h-10 rounded-xl border border-gray-200 text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 h-10 rounded-xl bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 active:scale-[0.98] transition-all duration-200 disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Delete Role"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Role Editor Modal ────────────────────────────────────────────

function RoleEditorModal({
  role,
  isOpen,
  onClose,
  onSave,
  saving,
  error,
}: {
  role: Role | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
  saving: boolean;
  error: string | null;
}) {
  const [name, setName] = useState(role?.name || "");
  const inputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(role?.name || "");
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [role, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <div>
            <h3 className="text-[15px] font-semibold text-primary-bold">
              {role ? "Edit Role" : "Create Role"}
            </h3>
            <p className="text-[12px] text-gray-400 mt-0.5">
              {role
                ? "Update role details"
                : "Add a new custom role to your organization"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-100">
              <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-[12px] text-red-600 leading-relaxed">
                {error}
              </p>
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium text-primary mb-2">
              Role Name
            </label>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSave(name)}
              placeholder="e.g., Marketing Manager"
              className="w-full h-11 px-4 rounded-xl bg-gray-50 border-0 text-[14px] text-primary-bold placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all duration-200"
            />
          </div>

          {role?.is_system && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-100">
              <Lock className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <p className="text-[12px] text-amber-700 leading-relaxed">
                This is a system role. Editing is limited to prevent breaking
                core functionality.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50/50 border-t border-gray-50">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-[13px] font-medium text-gray-500 hover:text-primary-bold hover:bg-gray-100 transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(name)}
            disabled={saving || !name.trim()}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-[13px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Saving...
              </span>
            ) : role ? (
              "Save Changes"
            ) : (
              "Create Role"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────

export default function RolesPage() {
  const { activeOrganizationId } = useOrganization();
  const canManageRoles = useCanManageRoles();
  const [roles, setRoles] = useState<Role[]>([]);
  const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [saving, setSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [deleteConfirm, setDeleteConfirm] = useState<Role | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ─── Data Loading ─────────────────────────────────────────────

  useEffect(() => {
    if (!activeOrganizationId) return;
    loadRoles();
  }, [activeOrganizationId]);

  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const data = await organizationService.roles(activeOrganizationId!);
      const normalized = data.map((r: any) => ({
        ...r,
        member_count: r.member_count || 0,
        permissions: r.permissions || [],
      }));
      setRoles(normalized);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "Failed to load roles");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Filtering & Sorting ────────────────────────────────────────

  useEffect(() => {
    let result = [...roles];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((r) => r.name.toLowerCase().includes(q));
    }
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "type":
          comparison = Number(a.is_system) - Number(b.is_system);
          break;
        case "members":
          comparison = (a.member_count || 0) - (b.member_count || 0);
          break;
      }
      return sortDir === "asc" ? comparison : -comparison;
    });
    setFilteredRoles(result);
  }, [roles, searchQuery, sortField, sortDir]);

  // ─── Actions ────────────────────────────────────────────────────

  const openRoleEditor = (role?: Role) => {
    setSelectedRole(role || null);
    setError(null);
    setIsRoleOpen(true);
  };

  const handleSaveRole = async (roleName: string) => {
    if (!activeOrganizationId || !roleName.trim()) return;
    setSaving(true);
    try {
      if (selectedRole) {
        await organizationService.updateRole(
          activeOrganizationId,
          selectedRole.id,
          { name: roleName.trim() },
        );
      } else {
        await organizationService.createRole(activeOrganizationId, {
          name: roleName.trim(),
        });
      }
      setIsRoleOpen(false);
      setSelectedRole(null);
      await loadRoles();
    } catch (err) {
      try {
        const apiErr: any = err;
        let msg = apiErr?.message || "Failed to save role";
        const details = apiErr?.details;
        if (details && typeof details === "object") {
          const parts: string[] = [];
          for (const k of Object.keys(details)) {
            const v = (details as any)[k];
            if (Array.isArray(v)) parts.push(v.join("; "));
            else if (typeof v === "string") parts.push(v);
            else parts.push(JSON.stringify(v));
          }
          if (parts.length) msg = parts.join(" — ");
        }
        setError(msg);
      } catch (e) {
        setError("Failed to save role");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!activeOrganizationId || !deleteConfirm) return;
    setIsDeleting(true);
    try {
      await organizationService.deleteRole(
        activeOrganizationId,
        deleteConfirm.id,
      );
      setDeleteConfirm(null);
      await loadRoles();
    } catch (err: any) {
      setError(err?.message || "Failed to delete role");
    } finally {
      setIsDeleting(false);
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
    total: roles.length,
    system: roles.filter((r) => r.is_system).length,
    custom: roles.filter((r) => !r.is_system).length,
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
              Roles & Permissions
            </h1>
            <p className="text-[13px] text-gray-400 mt-1">
              Define access levels and manage team permissions
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={loadRoles}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 hover:text-primary hover:bg-primary/5 transition-all duration-200"
              title="Refresh"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              onClick={() => openRoleEditor()}
              disabled={!canManageRoles}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-[13px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
            >
              <Plus className="w-4 h-4" />
              Create Role
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {[
            {
              label: "Total Roles",
              value: stats.total,
              icon: Layers,
              color: "text-primary",
            },
            {
              label: "System",
              value: stats.system,
              icon: Lock,
              color: "text-gray-500",
            },
            {
              label: "Custom",
              value: stats.custom,
              icon: Sparkles,
              color: "text-emerald-500",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-gray-100 hover:border-primary/20 hover:shadow-sm transition-all duration-300"
            >
              <div className={stat.color}>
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
      {error && !isRoleOpen && (
        <div className="mb-4">
          <InlineAlert message={error} />
        </div>
      )}

      {/* ── Main Content Area ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
            <input
              type="text"
              placeholder="Search roles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[240px] h-9 pl-9 pr-3 rounded-lg bg-gray-50 border-0 text-[13px] text-primary-bold placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all duration-200"
            />
          </div>

          {!canManageRoles && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 bg-gray-50 px-3 py-1.5 rounded-lg">
              <Lock className="w-3 h-3" />
              Read only
            </span>
          )}
        </div>

        {/* Table Header */}
        {filteredRoles.length > 0 && (
          <div className="grid grid-cols-[1fr_100px_80px_100px] gap-4 px-5 py-2.5 bg-gray-50/50 border-b border-gray-50">
            {[
              { field: "name" as SortField, label: "Role" },
              { field: "type" as SortField, label: "Type" },
              { field: "members" as SortField, label: "Members" },
              { field: "name" as SortField, label: "" },
            ].map((col, idx) => (
              <button
                key={idx}
                onClick={() => col.field && toggleSort(col.field)}
                className={`flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400 hover:text-primary transition-colors text-left ${
                  col.label === "" ? "justify-end" : ""
                }`}
              >
                {col.label}
                {col.label && (
                  <svg
                    className={`w-3 h-3 transition-colors ${
                      sortField === col.field
                        ? "text-primary"
                        : "text-gray-300"
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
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
              {[...Array(5)].map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : filteredRoles.length === 0 ? (
            <EmptyState onCreate={() => openRoleEditor()} />
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredRoles.map((role) => {
                const canEdit = canManageRoles && !role.is_system;

                return (
                  <div
                    key={role.id}
                    className="group grid grid-cols-[1fr_100px_80px_100px] gap-4 px-5 py-3.5 items-center hover:bg-gray-50/60 transition-colors duration-200"
                  >
                    {/* Role Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <RoleIcon name={role.name} isSystem={role.is_system} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-primary-bold truncate">
                          {role.name}
                        </div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {role.permissions?.length || 0} permissions
                        </div>
                      </div>
                    </div>

                    {/* Type */}
                    <div>
                      <RoleTypeBadge isSystem={role.is_system} />
                    </div>

                    {/* Members */}
                    <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
                      <Users className="w-3.5 h-3.5" />
                      <span className="font-medium">
                        {role.member_count || 0}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1">
                      {canManageRoles && (
                        <>
                          <button
                            onClick={() => openRoleEditor(role)}
                            className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-all duration-200"
                            title="Edit role"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => setDeleteConfirm(role)}
                              className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all duration-200"
                              title="Delete role"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                      {!canManageRoles && (
                        <span className="text-[11px] text-gray-300">
                          View only
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLoading && filteredRoles.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-50 bg-gray-50/30">
            <span className="text-[11px] text-gray-400">
              Showing {filteredRoles.length} of {roles.length} role
              {roles.length !== 1 ? "s" : ""}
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

      {/* ── Modals ───────────────────────────────────────────────── */}
      <RoleEditorModal
        role={selectedRole}
        isOpen={isRoleOpen}
        onClose={() => {
          setIsRoleOpen(false);
          setSelectedRole(null);
          setError(null);
        }}
        onSave={handleSaveRole}
        saving={saving}
        error={error}
      />

      {deleteConfirm && (
        <DeleteConfirmModal
          role={deleteConfirm}
          onConfirm={handleDeleteRole}
          onCancel={() => setDeleteConfirm(null)}
          isDeleting={isDeleting}
        />
      )}
    </div>
  );
}
