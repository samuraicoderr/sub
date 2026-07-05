"use client";

import { useRequiredAuth } from "@/lib/api/auth/authContext";
import { SmartAvatar } from "@/components/ui/SmartAvatar";
import { Mail, UserRound, Calendar, ShieldCheck } from "lucide-react";

export default function ProfilePage() {
  const { user } = useRequiredAuth();
  const fullName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.username ||
    "User";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your personal account information.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <SmartAvatar useSignedInUser size={96} charsToUseFromName={2} />
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{fullName}</h2>
            <p className="text-sm text-slate-500">@{user?.username}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {user?.is_email_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  <ShieldCheck size={12} />
                  Email verified
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                  Email unverified
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              <Mail size={14} />
              Email
            </div>
            <p className="text-sm font-medium text-slate-900">
              {user?.email ?? "—"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              <UserRound size={14} />
              Full name
            </div>
            <p className="text-sm font-medium text-slate-900">{fullName}</p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              <Calendar size={14} />
              Member since
            </div>
            <p className="text-sm font-medium text-slate-900">—</p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              <ShieldCheck size={14} />
              Account status
            </div>
            <p className="text-sm font-medium text-slate-900">Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}
