import { Crown, Shield, UserCheck } from "lucide-react";

const ROLES = [
  {
    role: "owner",
    label: "Owner",
    description: "Full control over the organization. Can manage billing, members, settings, and API keys.",
    icon: Crown,
    color: "text-amber-600 bg-amber-50",
  },
  {
    role: "admin",
    label: "Admin",
    description: "Can manage members, invitations, settings, and view all billing data.",
    icon: Shield,
    color: "text-slate-600 bg-slate-100",
  },
  {
    role: "billing_manager",
    label: "Billing Manager",
    description: "Can manage customers, plans, subscriptions, and view financial reports.",
    icon: Shield,
    color: "text-slate-600 bg-slate-100",
  },
  {
    role: "developer",
    label: "Developer",
    description: "Can manage API keys, webhooks, and view technical configuration.",
    icon: Shield,
    color: "text-slate-600 bg-slate-100",
  },
  {
    role: "viewer",
    label: "Viewer",
    description: "Read-only access to subscriptions, customers, and invoices.",
    icon: UserCheck,
    color: "text-slate-500 bg-slate-50",
  },
];

export default function RolesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Roles & Permissions</h1>
        <p className="mt-1 text-sm text-slate-500">Role-based access control for your organization.</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {ROLES.map((role) => (
              <tr key={role.role} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${role.color}`}>
                      <role.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{role.label}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-600">{role.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
