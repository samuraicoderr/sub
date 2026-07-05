"use client";

import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { useDunningAttempts } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { DunningAttempt } from "@/lib/api/types/billing.types";

function StatusBadge({ status }: { status: DunningAttempt["status"] }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    succeeded: "bg-emerald-100 text-emerald-700",
    failed: "bg-red-100 text-red-700",
    abandoned: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

function formatDate(dateString: string | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DunningList() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: attempts = [],
    isLoading,
    error,
  } = useDunningAttempts(activeOrganizationId);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading dunning attempts...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error
          ? error.message
          : "Failed to load dunning attempts"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dunning</h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor failed payment retry attempts.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Subscription
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Invoice
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Attempt
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Scheduled
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Attempted
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Next Retry
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {attempts.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No dunning attempts found.
                </td>
              </tr>
            )}
            {attempts.map((attempt) => (
              <tr key={attempt.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.subscriptionDetail(
                      attempt.subscription,
                    )}
                    className="hover:underline"
                  >
                    {attempt.subscription.slice(0, 8)}…
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.invoiceDetail(
                      attempt.invoice,
                    )}
                    className="hover:underline"
                  >
                    {attempt.invoice.slice(0, 8)}…
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  #{attempt.attempt_number}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <StatusBadge status={attempt.status} />
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {formatDate(attempt.scheduled_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {formatDate(attempt.attempted_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {formatDate(attempt.next_attempt_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
