import { Shield } from "lucide-react";

export default function RolesSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Roles</h1>
        <p className="mt-1 text-sm text-slate-500">
          View role-based permissions across your organization.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <Shield className="h-7 w-7 text-slate-400" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          Role management coming soon
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          This section will display roles and their permissions.
        </p>
      </div>
    </div>
  );
}
