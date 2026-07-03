import Link from "next/link";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import { Bell, Lock, Shield, User, Users } from "lucide-react";

const SETTINGS_LINKS = [
  { label: "Profile", description: "Manage your personal information", href: FrontendRoutes.dashboardRoutes.profile, icon: User },
  { label: "Security", description: "Password and two-factor authentication", href: FrontendRoutes.dashboardRoutes.passwordSecurity, icon: Lock },
  { label: "Team", description: "Manage members and their roles", href: FrontendRoutes.dashboardRoutes.teams, icon: Users },
  { label: "Roles", description: "View role-based permissions", href: FrontendRoutes.dashboardRoutes.roles, icon: Shield },
  { label: "Invitations", description: "Send and manage invites", href: FrontendRoutes.dashboardRoutes.invitations, icon: Bell },
  { label: "Audit logs", description: "Track organizational activity", href: FrontendRoutes.dashboardRoutes.auditLogs, icon: Shield },
  { label: "Notifications", description: "Configure notification preferences", href: FrontendRoutes.dashboardRoutes.notifications, icon: Bell },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your account and organization preferences.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SETTINGS_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
          >
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100">
              <link.icon className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{link.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{link.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
