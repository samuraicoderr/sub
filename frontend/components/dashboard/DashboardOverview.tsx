"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { Activity, Users, ArrowUpRight, ShieldCheck, CheckCircle } from "lucide-react";
import { useDashboardSummary } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { Invoice, Payment } from "@/lib/api/types/billing.types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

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

const mrrData = [
  { month: "Jan", mrr: 2100000 },
  { month: "Feb", mrr: 2400000 },
  { month: "Mar", mrr: 2900000 },
  { month: "Apr", mrr: 3100000 },
  { month: "May", mrr: 3800000 },
  { month: "Jun", mrr: 4500000 },
];

const planDistributionData = [
  { name: "Basic", value: 400 },
  { name: "Pro", value: 300 },
  { name: "Enterprise", value: 100 },
];
const PIE_COLORS = ["#0b6e4f", "#c5f045", "#2a6fb2"];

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

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-4">
        {/* MRR / ARR */}
        <div className="relative overflow-hidden rounded-md border border-[#c5f045] bg-[#c5f045] p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-900">
              <Activity size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-900">MRR / ARR</p>
          </div>
          <p className="text-3xl font-black tracking-tight text-slate-900">
            {formatCurrency(450000000)}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-700">
            ARR: {formatCurrency(5400000000)}
          </p>
        </div>

        {/* Active Subscribers */}
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Users size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-600">Active Subscribers</p>
          </div>
          <p className="text-3xl font-black tracking-tight text-slate-900">
            {summary?.active_subscriptions ?? 0}
          </p>
        </div>

        {/* Churn Rate */}
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <ArrowUpRight size={20} className="text-rose-600" />
            </div>
            <p className="text-sm font-semibold text-slate-600">Churn Rate</p>
          </div>
          <p className="text-3xl font-black tracking-tight text-slate-900">
            2.4%
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Last 30 days
          </p>
        </div>

        {/* Revenue Recovered */}
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ShieldCheck size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-600">Revenue Recovered</p>
          </div>
          <p className="text-3xl font-black tracking-tight text-slate-900">
            {formatCurrency(12500000)}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-600">
            Via Dunning & Fallback
          </p>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid gap-6 lg:grid-cols-2 mb-4">
        <section className="rounded-md border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-6">
            MRR Growth
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mrrData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#64748b' }} 
                  tickFormatter={(val) => `₦${(val / 1000000).toFixed(1)}M`}
                />
                <Tooltip 
                  formatter={(value: any) => [formatCurrency(Number(value) * 100), 'MRR']} 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="mrr" 
                  stroke="#0b6e4f" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#0b6e4f', strokeWidth: 2, stroke: '#fff' }} 
                  activeDot={{ r: 6 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-6">
            Subscription Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={planDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {planDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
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
