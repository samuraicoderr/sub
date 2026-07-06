"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  Loader2,
  LogOut,
  Mail,
  Plus,
  Settings,
  User,
  X,
} from "lucide-react";
import { useRequiredAuth } from "@/lib/api/auth/authContext";
import {
  useCreateOrganization,
  useMyInvitations,
  useAcceptMyInvitation,
} from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import appConfig from "@/lib/appconfig";
import { SmartAvatar } from "@/components/ui/SmartAvatar";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50) || undefined;

function InvitationCard({
  invitation,
  onAccept,
  onDecline,
  isProcessing,
}: {
  invitation: {
    id: string;
    organization: string;
    invited_by_email: string;
    role: string;
    expires_at: string;
  };
  onAccept: () => void;
  onDecline: () => void;
  isProcessing: boolean;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-5">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-900">
          <Mail size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            Invitation to {invitation.organization}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            From {invitation.invited_by_email} · Role: {invitation.role}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Expires {new Date(invitation.expires_at).toLocaleDateString()}
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={onAccept}
          disabled={isProcessing}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#c5f045] px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-[#b0d938] disabled:opacity-60"
        >
          {isProcessing ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}
          Accept
        </button>
        <button
          type="button"
          onClick={onDecline}
          disabled={isProcessing}
          className="flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <X size={14} />
          Decline
        </button>
      </div>
    </div>
  );
}

function CreateOrgCard({
  onOrganizationCreated,
}: {
  onOrganizationCreated: () => void;
}) {
  const [orgName, setOrgName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const createOrg = useCreateOrganization();

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    if (!orgName.trim()) return;

    try {
      await createOrg.mutateAsync({
        name: orgName.trim(),
        slug: slugify(orgName.trim()),
      });
      onOrganizationCreated();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Could not create organization.",
      );
    }
  }

  return (
    <div className="rounded-md border border-slate-200 bg-white p-6 sm:p-8">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#c5f045] text-slate-900">
        <Plus size={24} />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">
        Create an organization
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Start your own workspace. You will be the owner and can invite teammates
        later.
      </p>

      <form onSubmit={handleCreateOrg} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="org-name"
            className="block text-sm font-medium text-slate-700"
          >
            Organization name
          </label>
          <input
            id="org-name"
            type="text"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Acme Inc."
            className="mt-1 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c5f045] focus:outline-none focus:ring-2 focus:ring-[#c5f045]/30 transition-all"
          />
        </div>

        {createError && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {createError}
          </div>
        )}

        <button
          type="submit"
          disabled={createOrg.isPending || !orgName.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c5f045] px-5 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-[#b0d938] disabled:opacity-60"
        >
          {createOrg.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Building2 size={16} />
          )}
          Create organization
        </button>
      </form>
    </div>
  );
}

function InvitationList({
  onOrganizationCreated,
}: {
  onOrganizationCreated: () => void;
}) {
  const router = useRouter();
  const { data: invitations = [], isLoading: invitationsLoading } =
    useMyInvitations();
  const acceptInvite = useAcceptMyInvitation();

  async function handleAcceptInvitation(id: string) {
    try {
      await acceptInvite.mutateAsync(id);
      onOrganizationCreated();
    } catch {
      // error handled by mutation state
    }
  }

  const pendingInvitations = invitations.filter(
    (inv) => inv.status === "pending",
  );

  return (
    <div className="rounded-md border border-slate-200 bg-white p-6 sm:p-8">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-900">
        <Mail size={24} />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">
        Accept an invitation
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Pending invitations to organizations will appear here.
      </p>

      <div className="mt-6 space-y-3">
        {invitationsLoading ? (
          <div className="flex h-32 items-center justify-center text-sm text-slate-500">
            <Loader2 size={16} className="mr-2 animate-spin" />
            Loading invitations...
          </div>
        ) : pendingInvitations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
            <Mail className="mb-2 h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              No pending invitations
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Ask an admin to invite you to their workspace.
            </p>
          </div>
        ) : (
          pendingInvitations.map((invitation) => (
            <InvitationCard
              key={invitation.id}
              invitation={invitation}
              onAccept={() => handleAcceptInvitation(invitation.id)}
              onDecline={() =>
                router.push(FrontendRoutes.dashboardRoutes.notifications)
              }
              isProcessing={acceptInvite.isPending}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function EmptyOrgShell({
  onOrganizationCreated,
  children,
}: {
  onOrganizationCreated: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useRequiredAuth();
  const isDashboard = pathname === "/dashboard" || pathname === "/dashboard/";
  const isAccountPath =
    pathname.startsWith(FrontendRoutes.dashboardRoutes.profile) ||
    pathname.startsWith(FrontendRoutes.dashboardRoutes.settings) ||
    pathname.startsWith(FrontendRoutes.dashboardRoutes.notifications);

  const userName =
    user?.username ||
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    "Operator";

  return (
    <div className="flex min-h-screen flex-col bg-[#f9fafb]">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-[#e5e7eb] bg-white px-6 py-4">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src={appConfig.logos.hue}
            alt={appConfig.appName}
            width={40}
            height={40}
            className="h-10 w-10"
            priority
          />
          <span className="cook-font text-[25px] leading-none">Sub</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={FrontendRoutes.dashboardRoutes.profile}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-slate-100 ${pathname.startsWith(FrontendRoutes.dashboardRoutes.profile) ? "bg-slate-100 text-slate-900" : "text-slate-700"}`}
          >
            <User size={16} />
            <span className="hidden sm:inline">Profile</span>
          </Link>
          <Link
            href={FrontendRoutes.dashboardRoutes.notifications}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-slate-100 ${pathname.startsWith(FrontendRoutes.dashboardRoutes.notifications) ? "bg-slate-100 text-slate-900" : "text-slate-700"}`}
          >
            <Bell size={16} />
            <span className="hidden sm:inline">Notifications</span>
          </Link>
          <Link
            href={FrontendRoutes.dashboardRoutes.settings}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-slate-100 ${pathname.startsWith(FrontendRoutes.dashboardRoutes.settings) ? "bg-slate-100 text-slate-900" : "text-slate-700"}`}
          >
            <Settings size={16} />
            <span className="hidden sm:inline">Settings</span>
          </Link>
          <button
            type="button"
            onClick={() => logout?.()}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {isAccountPath ? (
          <div className="space-y-6">
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              You are not part of any organization yet. Create or join one from{" "}
              <Link href="/dashboard" className="font-semibold underline">
                the dashboard
              </Link>{" "}
              to start billing.
            </div>
            {children}
          </div>
        ) : (
          <>
            <div className="mb-10 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#c5f045]/20 border-2 border-[#c5f045]">
                <SmartAvatar useSignedInUser size={56} charsToUseFromName={2} className="!bg-transparent text-slate-900" />
              </div>
              <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
                Welcome, {userName}
              </h1>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
                You are not part of any organization yet. Create one to start
                billing, or accept an invitation below.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <CreateOrgCard onOrganizationCreated={onOrganizationCreated} />
              <InvitationList onOrganizationCreated={onOrganizationCreated} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
