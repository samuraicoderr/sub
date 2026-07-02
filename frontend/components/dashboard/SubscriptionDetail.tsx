"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CreditCard, User } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { billingService } from "@/lib/api/services/BillingService";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { Customer, Invoice, Plan, Subscription } from "@/lib/api/types/billing.types";

function formatDate(dateString: string | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCurrency(amount: number, currency = "NGN"): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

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

export function SubscriptionDetail({ subscriptionId }: { subscriptionId: string }) {
  const { activeOrganizationId } = useOrganization();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrganizationId) return;

    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      setError(null);
      try {
        const subscriptionData = await billingService.getSubscription(
          activeOrganizationId!,
          subscriptionId
        );
        const [customerData, planData, invoiceData] = await Promise.all([
          billingService.getCustomer(activeOrganizationId!, subscriptionData.customer),
          billingService.getPlan(activeOrganizationId!, subscriptionData.plan),
          billingService.listInvoices(activeOrganizationId!),
        ]);
        if (!cancelled) {
          setSubscription(subscriptionData);
          setCustomer(customerData);
          setPlan(planData);
          setInvoices(invoiceData.filter((i) => i.subscription === subscriptionId));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load subscription");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId, subscriptionId]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading subscription...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        Subscription not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={FrontendRoutes.dashboardRoutes.subscriptions}
          className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Subscriptions
        </Link>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Subscription {subscription.id.slice(-8).toUpperCase()}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Manage billing and status.</p>
        </div>
        <StatusBadge status={subscription.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <User size={16} />
            Customer
          </div>
          {customer ? (
            <Link
              href={FrontendRoutes.dashboardRoutes.customerDetail(customer.id)}
              className="mt-2 block text-base font-semibold text-slate-900 hover:underline"
            >
              {customer.name}
            </Link>
          ) : (
            <p className="mt-2 text-base font-semibold text-slate-900">—</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <CreditCard size={16} />
            Plan
          </div>
          {plan ? (
            <Link
              href={FrontendRoutes.dashboardRoutes.planDetail(plan.id)}
              className="mt-2 block text-base font-semibold text-slate-900 hover:underline"
            >
              {plan.name} · {formatCurrency(plan.amount, plan.currency)} / {plan.interval}
            </Link>
          ) : (
            <p className="mt-2 text-base font-semibold text-slate-900">—</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Calendar size={16} />
            Current period
          </div>
          <p className="mt-2 text-base font-semibold text-slate-900">
            {formatDate(subscription.current_period_start)} -{" "}
            {formatDate(subscription.current_period_end)}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Invoices</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {invoices.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-slate-500">
              No invoices for this subscription.
            </li>
          )}
          {invoices.map((invoice) => (
            <li key={invoice.id} className="px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <Link
                    href={FrontendRoutes.dashboardRoutes.invoiceDetail(invoice.id)}
                    className="text-sm font-medium text-slate-900 hover:underline"
                  >
                    {invoice.id.slice(-8).toUpperCase()}
                  </Link>
                  <p className="text-xs text-slate-500">{formatDate(invoice.created_at)}</p>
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
    </div>
  );
}
