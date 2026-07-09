"use client";

import { TableSkeleton } from "./TableSkeleton";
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

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {attempts.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No dunning attempts found.
          </div>
        ) : (
          attempts.map((attempt) => (
            <div key={attempt.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium text-slate-900 text-sm">
                  Attempt #{attempt.attempt_number}
                </span>
                <StatusBadge status={attempt.status} />
              </div>
              <div className="grid gap-2 text-sm text-slate-600 mb-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Sub:</span>
                  <Link
                    href={FrontendRoutes.dashboardRoutes.subscriptionDetail(attempt.subscription)}
                    className="hover:underline text-slate-900"
                  >
                    {attempt.subscription.slice(0, 8)}…
                  </Link>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Inv:</span>
                  <Link
                    href={FrontendRoutes.dashboardRoutes.invoiceDetail(attempt.invoice)}
                    className="hover:underline text-slate-900"
                  >
                    {attempt.invoice.slice(0, 8)}…
                  </Link>
                </div>
              </div>
              <div className="grid gap-1 text-xs text-slate-500 pt-3 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Scheduled:</span>
                  <span>{formatDate(attempt.scheduled_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Attempted:</span>
                  <span>{formatDate(attempt.attempted_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Next Retry:</span>
                  <span>{formatDate(attempt.next_attempt_at)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-hidden rounded-md border border-slate-200 bg-white">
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
