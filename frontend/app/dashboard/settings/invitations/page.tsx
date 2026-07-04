"use client";

import { useState } from "react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import {
  useOrganizationInvitations,
  useCreateOrganizationInvitation,
  useRevokeOrganizationInvitation,
  useResendOrganizationInvitation,
} from "@/lib/api/query";
import type { OrganizationRoleType } from "@/lib/api/types/organizations.types";
import {
  AlertTriangle,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";

const ROLE_LABELS: Record<OrganizationRoleType, string> = {
  owner: "Owner",
  admin: "Admin",
  developer: "Developer",
  billing_manager: "Billing Manager",
  viewer: "Viewer",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-emerald-100 text-emerald-700",
  revoked: "bg-slate-100 text-slate-600",
  expired: "bg-red-100 text-red-700",
  declined: "bg-slate-100 text-slate-600",
};

function InviteForm({
  organizationId,
  isSubmitting,
  onSubmit,
}: {
  organizationId: string;
  isSubmitting: boolean;
  onSubmit: (email: string, role: OrganizationRoleType) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrganizationRoleType>("viewer");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    onSubmit(email.trim(), role);
    setEmail("");
    setRole("viewer");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="min-w-[220px] flex-1">
        <label
          htmlFor="invite-email"
          className="block text-sm font-medium text-slate-700"
        >
          Email address
        </label>
        <input
          id="invite-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="colleague@company.com"
          className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#7e91a2] focus:outline-none focus:ring-1 focus:ring-[#7e91a2]"
        />
      </div>
      <div>
        <label
          htmlFor="invite-role"
          className="block text-sm font-medium text-slate-700"
        >
          Role
        </label>
        <select
          id="invite-role"
          value={role}
          onChange={(e) => setRole(e.target.value as OrganizationRoleType)}
          className="mt-1 h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#7e91a2] focus:outline-none focus:ring-1 focus:ring-[#7e91a2]"
        >
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={isSubmitting || !email.trim()}
        className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-white transition hover:bg-primary-bold disabled:opacity-60"
      >
        {isSubmitting ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Send size={14} />
        )}
        Send invite
      </button>
    </form>
  );
}

function RevokeConfirmModal({
  email,
  isRevoking,
  onConfirm,
  onCancel,
}: {
  email: string;
  isRevoking: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="mb-2 text-center text-[16px] font-semibold text-slate-900">
          Revoke invitation
        </h3>
        <p className="mb-6 text-center text-[13px] leading-relaxed text-slate-500">
          The invitation to{" "}
          <span className="font-medium text-slate-900">{email}</span> will be
          cancelled. They will not be able to accept it.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            disabled={isRevoking}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isRevoking}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-red-600 disabled:opacity-50"
          >
            {isRevoking ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
            Revoke
          </button>
        </div>
      </div>
    </div>
  );
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function InvitationsSettingsPage() {
  const { activeOrganizationId, isAdmin } = useOrganization();
  const { data: invitations = [], isLoading } =
    useOrganizationInvitations(activeOrganizationId);
  const createInvite = useCreateOrganizationInvitation();
  const revokeInvite = useRevokeOrganizationInvitation();
  const resendInvite = useResendOrganizationInvitation();

  const [revokeTarget, setRevokeTarget] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  function handleInvite(email: string, role: OrganizationRoleType) {
    if (!activeOrganizationId) return;
    setFormError(null);
    createInvite.mutate(
      {
        organization: activeOrganizationId,
        invitee_email: email,
        role,
      },
      {
        onError: (err) => {
          setFormError(
            err instanceof Error ? err.message : "Could not send invitation.",
          );
        },
      },
    );
  }

  function handleRevoke() {
    if (!revokeTarget || !activeOrganizationId) return;
    revokeInvite.mutate(
      { id: revokeTarget.id, organizationId: activeOrganizationId },
      { onSuccess: () => setRevokeTarget(null) },
    );
  }

  function handleResend(id: string) {
    if (!activeOrganizationId) return;
    resendInvite.mutate({ id, organizationId: activeOrganizationId });
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        <Loader2 size={16} className="mr-2 animate-spin" />
        Loading invitations...
      </div>
    );
  }

  if (!activeOrganizationId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Select an organization to manage invitations.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Invitations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Send and manage organization invitations.
        </p>
      </div>

      {!isAdmin && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>Only admins can manage invitations.</p>
        </div>
      )}

      {isAdmin && (
        <>
          <InviteForm
            organizationId={activeOrganizationId}
            isSubmitting={createInvite.isPending}
            onSubmit={handleInvite}
          />

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {formError}
            </div>
          )}
        </>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Sent
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Expires
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {invitations.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Mail className="h-6 w-6 text-slate-300" />
                    <p>No invitations sent yet.</p>
                  </div>
                </td>
              </tr>
            )}
            {invitations.map((invitation) => (
              <tr key={invitation.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  {invitation.invitee_email}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {ROLE_LABELS[invitation.role] ?? invitation.role}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[invitation.status] ?? "bg-slate-100 text-slate-600"}`}
                  >
                    {invitation.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {formatDate(invitation.created_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Clock size={12} className="text-slate-400" />
                    {formatDate(invitation.expires_at)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                  {invitation.status === "pending" && isAdmin && (
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleResend(invitation.id)}
                        disabled={resendInvite.isPending}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                        title="Resend"
                        aria-label="Resend invitation"
                      >
                        {resendInvite.isPending ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <RefreshCw size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRevokeTarget({
                            id: invitation.id,
                            email: invitation.invitee_email,
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        title="Revoke"
                        aria-label="Revoke invitation"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {revokeTarget && (
        <RevokeConfirmModal
          email={revokeTarget.email}
          isRevoking={revokeInvite.isPending}
          onConfirm={handleRevoke}
          onCancel={() => setRevokeTarget(null)}
        />
      )}
    </div>
  );
}
