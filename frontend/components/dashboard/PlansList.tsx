"use client";

import { TableSkeleton } from "./TableSkeleton";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { usePlans } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";

function formatCurrency(amount: number, currency = "NGN"): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

function formatInterval(interval: string, count: number): string {
  const plural = count === 1 ? "" : "s";
  return `${count} ${interval}${plural}`;
}

export function PlansList() {
  const { activeOrganizationId } = useOrganization();
  const { data: plans = [], isLoading, error } = usePlans(activeOrganizationId);

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error ? error.message : "Failed to load plans"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Plans</h1>
          <p className="mt-1 text-sm text-slate-500">
            Define pricing, billing intervals, and trials.
          </p>
        </div>
        <Link
          href={FrontendRoutes.dashboardRoutes.plans + "/new"}
          className="rounded-full bg-[#c5f045] px-4 py-2 text-sm font-medium text-slate-900 font-bold hover:bg-[#b0d938] transition-colors"
        >
          Create plan
        </Link>
      </div>

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {plans.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No plans found.
          </div>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <Link
                  href={FrontendRoutes.dashboardRoutes.planDetail(plan.id)}
                  className="font-medium text-slate-900 hover:underline"
                >
                  {plan.name}
                </Link>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${ plan.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600" }`}
                >
                  {plan.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600 mb-3">
                <span>{formatCurrency(plan.amount, plan.currency)} / {formatInterval(plan.interval, plan.interval_count)}</span>
                <span className="text-slate-500 text-xs">Trial: {plan.trial_period_days > 0 ? `${plan.trial_period_days} days` : "None"}</span>
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-3">
                <Link
                  href={`${FrontendRoutes.dashboardRoutes.plans}/${plan.id}/edit`}
                  className="font-medium text-slate-700 hover:text-slate-900 text-sm"
                >
                  Edit Plan
                </Link>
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
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Interval
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Trial
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {plans.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No plans found.
                </td>
              </tr>
            )}
            {plans.map((plan) => (
              <tr key={plan.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.planDetail(plan.id)}
                    className="hover:underline"
                  >
                    {plan.name}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatCurrency(plan.amount, plan.currency)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatInterval(plan.interval, plan.interval_count)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {plan.trial_period_days > 0
                    ? `${plan.trial_period_days} days`
                    : "None"}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${ plan.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600" }`}
                  >
                    {plan.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                  <Link
                    href={`${FrontendRoutes.dashboardRoutes.plans}/${plan.id}/edit`}
                    className="font-medium text-slate-700 hover:text-slate-900"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
