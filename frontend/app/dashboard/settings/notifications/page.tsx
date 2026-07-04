import { Bell } from "lucide-react";

export default function NotificationPreferencesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure how and when you receive notifications.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <Bell className="h-7 w-7 text-slate-400" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          Notification preferences coming soon
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          This section will let you choose which events you want to be notified about.
        </p>
      </div>
    </div>
  );
}
