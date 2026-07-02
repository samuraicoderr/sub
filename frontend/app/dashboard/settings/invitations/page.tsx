"use client";

import { useEffect, useState } from "react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import type {
  OrganizationInvitation,
  OrganizationRoleType,
} from "@/lib/api/types/organizations.types";
import { CheckCircle2, Clock, Mail, Plus, Send, Trash2, UserPlus, XCircle } from "lucide-react";

const ROLE_LABELS: Record<OrganizationRoleType, string> = {
  owner: "Owner",
  admin: "Admin",
  developer: "Developer",
  billing_manager: "Billing Manager",
  viewer: "Viewer",
};

const ROLE_OPTIONS: OrganizationRoleType[] = ["admin", "developer", "billing_manager", "viewer"];

function StatusBadge({ status }: { status: OrganizationInvitation["status"] }) {
  const config = {
    pending: { classes: "bg-amber-50 text-amber-600 border-amber-200", icon: <Clock className="h-3 w-3" />, label: "Pending" },
    accepted: { classes: "bg-emerald-50 text-emerald-600 border-emerald-200", icon: <CheckCircle2 className="h-3 w-3" />, label: "Accepted" },
    declined: { classes: "bg-red-50 text-red-600 border-red-200", icon: <XCircle className="h-3 w-3" />, label: "Declined" },
    revoked: { classes: "bg-slate-100 text-slate-500 border-slate-200", icon: <XCircle className="h-3 w-3" />, label: "Revoked" },
    expired: { classes: "bg-slate-100 text-slate-500 border-slate-200", icon: <Clock className="h-3 w-3" />, label: "Expired" },
  }[status] ?? { classes: "bg-slate-100 text-slate-500 border-slate-200", icon: <Clock className="h-3 w-3" />, label: status };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${config.classes}`}>
      {config.icon}
      {config.label}
    </span>
  );
}

function InviteModal({
  isOpen,
  onClose,
  onSend,
  isSending,
  error,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSend: (email: string, role: OrganizationRoleType) => void;
  isSending: boolean;
  error: string | null;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrganizationRoleType>("viewer");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="px-6 py-4">
          <h3 className="text-[15px] font-semibold text-slate-900">Invite member</h3>
          <p className="mt-1 text-[12px] text-slate-500">Send an invitation to join your organization.</p>
        </div>

        <div className="space-y-4 px-6 pb-6">
          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-[12px] text-red-600">{error}</div>
          )}

          <div>
            <label htmlFor="invite-email" className="mb-1.5 block text-[13px] font-medium text-slate-700">Email</label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control"
              placeholder="colleague@example.com"
            />
          </div>

          <div>
            <label htmlFor="invite-role" className="mb-1.5 block text-[13px] font-medium text-slate-700">Role</label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value as OrganizationRoleType)}
              className="form-control"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-slate-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <div className="flex-1" />
          <button
            onClick={() => onSend(email, role)}
            disabled={isSending || !email}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isSending ? "Sending..." : "Send invitation"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InvitationsPage() {
  const { activeOrganizationId, isAdmin } = useOrganization();
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrganizationId) return;
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await organizationService.invitations();
        if (!cancelled) setInvitations(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load invitations");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [activeOrganizationId]);

  async function handleSend(email: string, role: OrganizationRoleType) {
    if (!activeOrganizationId) return;
    setIsSending(true);
    setSendError(null);
    try {
      const created = await organizationService.createInvitation({
        organization: activeOrganizationId,
        invitee_email: email,
        role,
      });
      setInvitations((prev) => [created, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Could not send invitation");
    } finally {
      setIsSending(false);
    }
  }

  async function handleRevoke(invitationId: string) {
    if (!window.confirm("Revoke this invitation?")) return;
    setActionLoading(invitationId);
    try {
      await organizationService.revokeInvitation(invitationId);
      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: "revoked" } : inv))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke invitation");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleResend(invitationId: string) {
    setActionLoading(invitationId);
    try {
      await organizationService.resendInvitation(invitationId);
      // Refresh the list
      const data = await organizationService.invitations();
      setInvitations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend invitation");
    } finally {
      setActionLoading(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading invitations...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Invitations</h1>
          <p className="mt-1 text-sm text-slate-500">Manage pending and past invitations.</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Invite member
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {invitations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-center shadow-sm">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <Mail className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mb-1.5 text-[15px] font-semibold text-slate-900">No invitations yet</h3>
          <p className="mb-6 max-w-[280px] text-[13px] leading-relaxed text-slate-400">
            Invite team members to collaborate. They will receive an email with a secure link to join.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4" />
            Invite your first member
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Sent</th>
                {isAdmin && (
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {invitations.map((invitation) => (
                <tr key={invitation.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                    {invitation.invitee_email}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                    {ROLE_LABELS[invitation.role] ?? invitation.role}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <StatusBadge status={invitation.status} />
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {new Date(invitation.created_at).toLocaleDateString()}
                  </td>
                  {isAdmin && (
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                      <div className="flex items-center justify-end gap-2">
                        {invitation.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleResend(invitation.id)}
                              disabled={actionLoading === invitation.id}
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span className="text-xs">Resend</span>
                            </button>
                            <button
                              onClick={() => handleRevoke(invitation.id)}
                              disabled={actionLoading === invitation.id}
                              className="inline-flex items-center gap-1 text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="text-xs">Revoke</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <InviteModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setSendError(null); }}
        onSend={handleSend}
        isSending={isSending}
        error={sendError}
      />
    </div>
  );
}
