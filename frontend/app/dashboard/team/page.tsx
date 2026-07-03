"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { OrganizationMembership, OrganizationRoleType } from "@/lib/api/types/organizations.types";
import { AlertTriangle, Crown, Mail, Shield, UserCheck, UserX, Users, X } from "lucide-react";

const ROLE_LABELS: Record<OrganizationRoleType, string> = {
  owner: "Owner",
  admin: "Admin",
  developer: "Developer",
  billing_manager: "Billing Manager",
  viewer: "Viewer",
};

const ROLE_OPTIONS: OrganizationRoleType[] = ["owner", "admin", "developer", "billing_manager", "viewer"];

function RoleBadge({ role }: { role: OrganizationRoleType }) {
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
        isOwner
          ? "bg-amber-50 text-amber-600 border-amber-200"
          : isAdmin
          ? "bg-primary/10 text-primary border-primary/20"
          : "bg-slate-50 text-slate-500 border-slate-200"
      }`}
    >
      {isOwner && <Crown className="w-2.5 h-2.5" />}
      {isAdmin && <Shield className="w-2.5 h-2.5" />}
      {!isOwner && !isAdmin && <UserCheck className="w-2.5 h-2.5" />}
      {ROLE_LABELS[role]}
    </span>
  );
}

function RemoveConfirmModal({
  member,
  onConfirm,
  onCancel,
  isRemoving,
}: {
  member: OrganizationMembership;
  onConfirm: () => void;
  onCancel: () => void;
  isRemoving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <UserX className="h-6 w-6 text-red-500" />
        </div>
        <h3 className="mb-2 text-center text-[16px] font-semibold text-slate-900">Remove Member</h3>
        <p className="mb-6 text-center text-[13px] leading-relaxed text-slate-500">
          Remove <span className="font-medium text-slate-900">{member.user_name}</span> from this
          organization? They will lose all access immediately.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            disabled={isRemoving}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isRemoving}
            className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-red-600 disabled:opacity-50"
          >
            {isRemoving ? "Removing..." : "Remove"}
          </button>
        </div>
      </div>
    </div>
  );
}

function MemberEditorModal({
  member,
  isOpen,
  onClose,
  onSave,
  onRemove,
  saving,
  error,
}: {
  member: OrganizationMembership | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (role: OrganizationRoleType) => void;
  onRemove: () => void;
  saving: boolean;
  error: string | null;
}) {
  const [selectedRole, setSelectedRole] = useState<OrganizationRoleType>(member?.role ?? "viewer");
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  if (!isOpen || !member) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
        <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
        <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900">Edit Member</h3>
              <p className="truncate text-[12px] text-slate-400 max-w-[200px]">{member.user_name}</p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-5 p-6">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                <p className="text-[12px] leading-relaxed text-red-600">{error}</p>
              </div>
            )}

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="text-[13px] font-medium text-slate-900 truncate">{member.user_name}</div>
              <div className="text-[11px] text-slate-400 truncate">{member.user_email}</div>
              <div className="mt-1">
                <RoleBadge role={member.role} />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[13px] font-medium text-slate-700">Assign Role</label>
              <div className="space-y-2">
                {ROLE_OPTIONS.map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    disabled={saving}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-all ${
                      selectedRole === role
                        ? "bg-slate-100 border-2 border-slate-300"
                        : "bg-slate-50 border-2 border-transparent hover:bg-slate-100"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        role === "owner"
                          ? "bg-amber-100"
                          : role === "admin"
                          ? "bg-slate-200"
                          : "bg-slate-100"
                      }`}
                    >
                      {role === "owner" ? (
                        <Crown className="h-3.5 w-3.5 text-amber-500" />
                      ) : role === "admin" ? (
                        <Shield className="h-3.5 w-3.5 text-slate-500" />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-slate-900">{ROLE_LABELS[role]}</div>
                    </div>
                    {selectedRole === role && (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900">
                        <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 px-6 py-4">
            <button
              onClick={() => setShowRemoveConfirm(true)}
              className="rounded-xl border border-red-200 px-4 py-2.5 text-[13px] font-medium text-red-600 hover:bg-red-50"
            >
              Remove
            </button>
            <div className="flex-1" />
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => onSave(selectedRole)}
              disabled={saving}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>

      {showRemoveConfirm && (
        <RemoveConfirmModal
          member={member}
          onConfirm={onRemove}
          onCancel={() => setShowRemoveConfirm(false)}
          isRemoving={saving}
        />
      )}
    </>
  );
}

export default function TeamPage() {
  const { activeOrganizationId, isAdmin } = useOrganization();
  const [members, setMembers] = useState<OrganizationMembership[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<OrganizationMembership | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const filteredMembers = members.filter((m) => m.organization === activeOrganizationId);

  useEffect(() => {
    if (!activeOrganizationId) return;
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await organizationService.memberships();
        if (!cancelled) setMembers(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load members");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [activeOrganizationId]);

  async function handleSave(role: OrganizationRoleType) {
    if (!editingMember) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await organizationService.updateMembership(editingMember.id, { role });
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditingMember(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not update member");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(membershipId: string) {
    try {
      await organizationService.removeMembership(membershipId);
      setMembers((prev) => prev.filter((m) => m.id !== membershipId));
      setEditingMember(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not remove member");
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading team...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Team</h1>
          <p className="mt-1 text-sm text-slate-500">Manage members and their roles.</p>
        </div>
        {isAdmin && (
          <Link
            href={FrontendRoutes.dashboardRoutes.invitations}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Mail className="h-4 w-4" />
            Invite members
          </Link>
        )}
      </div>

      {filteredMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-center shadow-sm">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <Users className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mb-1.5 text-[15px] font-semibold text-slate-900">No team members yet</h3>
          <p className="mb-6 max-w-[280px] text-[13px] leading-relaxed text-slate-400">
            Invite team members to collaborate. Manage roles and permissions from one place.
          </p>
          <Link
            href={FrontendRoutes.dashboardRoutes.invitations}
            className="flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-slate-800"
          >
            <Mail className="h-4 w-4" />
            Invite members
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  Joined
                </th>
                {isAdmin && (
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${
                          member.role === "owner" ? "bg-amber-100" : "bg-slate-100"
                        }`}
                      >
                        {member.role === "owner" ? (
                          <Crown className="h-4 w-4 text-amber-500" />
                        ) : (
                          <span className="text-[11px] font-bold text-slate-600">
                            {member.user_name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{member.user_name}</p>
                        <p className="text-xs text-slate-500">{member.user_email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <RoleBadge role={member.role} />
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {new Date(member.created_at).toLocaleDateString()}
                  </td>
                  {isAdmin && (
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                      <button
                        onClick={() => setEditingMember(member)}
                        className="font-medium text-slate-700 hover:text-slate-900"
                      >
                        Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MemberEditorModal
        member={editingMember}
        isOpen={!!editingMember}
        onClose={() => { setEditingMember(null); setSaveError(null); }}
        onSave={(role) => { void handleSave(role); }}
        onRemove={() => {
          if (editingMember) void handleRemove(editingMember.id);
        }}
        saving={saving}
        error={saveError}
      />
    </div>
  );
}
