"use client";

import { useState } from "react";
import { TableSkeleton } from "./TableSkeleton";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { useSubscriptions } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import { CreateSubscriptionModal } from "./CreateSubscriptionModal";

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700",
    trialing: "bg-blue-100 text-blue-700",
    past_due: "bg-amber-100 text-amber-700",
    unpaid: "bg-red-100 text-red-700",
    canceled: "bg-slate-100 text-slate-600",
    incomplete: "bg-slate-100 text-slate-600",
    incomplete_expired: "bg-slate-100 text-slate-600",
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
  });
}

export function SubscriptionsList() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: subscriptions = [],
    isLoading,
    error,
  } = useSubscriptions(activeOrganizationId);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error
          ? error.message
          : "Failed to load subscriptions"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Subscriptions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage active and past subscriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Create subscription
        </button>
      </div>

      {isCreateModalOpen && activeOrganizationId && (
        <CreateSubscriptionModal
          organizationId={activeOrganizationId}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {subscriptions.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No subscriptions found.
          </div>
        ) : (
          subscriptions.map((subscription) => (
            <div key={subscription.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <Link
                  href={FrontendRoutes.dashboardRoutes.subscriptionDetail(subscription.id)}
                  className="hover:opacity-80"
                >
                  <StatusBadge status={subscription.status} />
                </Link>
                <div className="text-xs font-medium text-slate-700">
                  {formatDate(subscription.current_period_start)} - {formatDate(subscription.current_period_end)}
                </div>
              </div>
              <div className="grid gap-2 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">Trial Ends:</span>
                  <span>{formatDate(subscription.trial_end)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Canceled:</span>
                  <span>{formatDate(subscription.canceled_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cancel at End:</span>
                  <span>{subscription.cancel_at_period_end ? "Yes" : "No"}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Current period
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Trial ends
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Canceled
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Cancel at period end
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {subscriptions.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No subscriptions found.
                </td>
              </tr>
            )}
            {subscriptions.map((subscription) => (
              <tr key={subscription.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.subscriptionDetail(
                      subscription.id,
                    )}
                    className="hover:underline"
                  >
                    <StatusBadge status={subscription.status} />
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(subscription.current_period_start)} -{" "}
                  {formatDate(subscription.current_period_end)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(subscription.trial_end)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(subscription.canceled_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {subscription.cancel_at_period_end ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
