import { User } from "lucide-react";

export default function ProfileSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Profile settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Update your public profile and personal details.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <User className="h-7 w-7 text-slate-400" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          Profile editing coming soon
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          This section will let you update your name, avatar, and contact details.
        </p>
      </div>
    </div>
  );
}
