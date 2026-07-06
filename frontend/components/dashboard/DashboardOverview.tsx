"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { Activity, Users, CheckCircle } from "lucide-react";
import { useDashboardSummary } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { Invoice, Payment } from "@/lib/api/types/billing.types";

function formatCurrency(amount: number, currency = "NGN"): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700",
    paid: "bg-emerald-100 text-emerald-700",
    succeeded: "bg-emerald-100 text-emerald-700",
    trialing: "bg-blue-100 text-blue-700",
    past_due: "bg-amber-100 text-amber-700",
    unpaid: "bg-red-100 text-red-700",
    failed: "bg-red-100 text-red-700",
    void: "bg-slate-100 text-slate-600",
    draft: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

export function DashboardOverview() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: summary,
    isLoading,
    error,
  } = useDashboardSummary(activeOrganizationId);

  const cards = useMemo(
    () => [
      {
        label: "Active subscriptions",
        value: summary?.active_subscriptions ?? 0,
      },
      { label: "Trialing", value: summary?.trialing_subscriptions ?? 0 },
      { label: "Past due", value: summary?.past_due_subscriptions ?? 0 },
      { label: "Unpaid", value: summary?.unpaid_subscriptions ?? 0 },
      { label: "Total customers", value: summary?.total_customers ?? 0 },
      { label: "Active plans", value: summary?.active_plans ?? 0 },
      {
        label: "Overdue amount",
        value: formatCurrency(summary?.overdue_amount ?? 0),
      },
    ],
    [summary],
  );

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-sm text-slate-500">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error ? error.message : "Failed to load summary"}
      </div>
    );
  }

  if (!activeOrganizationId) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        Please select an organization to view the dashboard.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track subscriptions, revenue, and account health.
        </p>
      </div>

      {/* 3 Main KPIs */}
      <div className="grid gap-4 sm:grid-cols-3 mb-4">
        {cards.filter(c => ["Active subscriptions", "Total customers", "Active plans"].includes(c.label)).map((card, index) => {
          const isFirst = index === 0;
          return (
            <div
              key={card.label}
              className={`relative overflow-hidden rounded-md border p-6 transition-all ${
                isFirst
                  ? "bg-[#c5f045] border-[#c5f045] shadow-sm"
                  : "bg-[#c5f045]/10 border-[#c5f045]/40"
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isFirst ? "bg-slate-900/10 text-slate-900" : "bg-[#c5f045]/20 text-[#8ba830]"}`}>
                  {card.label === "Active subscriptions" && <Activity size={20} />}
                  {card.label === "Total customers" && <Users size={20} />}
                  {card.label === "Active plans" && <CheckCircle size={20} />}
                </div>
                <p className={`text-sm font-semibold ${isFirst ? "text-slate-900" : "text-slate-800"}`}>
                  {card.label}
                </p>
              </div>
              <p className={`text-4xl font-black tracking-tight ${isFirst ? "text-slate-900" : "text-slate-900"}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* 4 Secondary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.filter(c => !["Active subscriptions", "Total customers", "Active plans"].includes(c.label)).map((card) => (
          <div
            key={card.label}
            className="rounded-md border border-slate-200 bg-white p-5"
          >
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent invoices
            </h2>
            <Link
              href={FrontendRoutes.dashboardRoutes.invoices}
              className="text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              View all
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {(summary?.recent_invoices ?? []).length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-slate-500">
                No invoices yet.
              </li>
            )}
            {(summary?.recent_invoices ?? []).map((invoice: Invoice) => (
              <li key={invoice.id} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {invoice.id.slice(-8).toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(invoice.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={invoice.status} />
                    <span className="text-sm font-medium text-slate-900">
                      {formatCurrency(invoice.amount_due)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-md border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent payments
            </h2>
            <Link
              href={FrontendRoutes.dashboardRoutes.payments}
              className="text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              View all
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {(summary?.recent_payments ?? []).length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-slate-500">
                No payments yet.
              </li>
            )}
            {(summary?.recent_payments ?? []).map((payment: Payment) => (
              <li key={payment.id} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {payment.id.slice(-8).toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(payment.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={payment.status} />
                    <span className="text-sm font-medium text-slate-900">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
