"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, User } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { billingService } from "@/lib/api/services/BillingService";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { Customer, Subscription, Invoice } from "@/lib/api/types/billing.types";

function formatDate(dateString: string | null): string {
  if (!dateString) return "—";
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
    open: "bg-blue-100 text-blue-700",
    void: "bg-slate-100 text-slate-600",
    draft: "bg-slate-100 text-slate-600",
    canceled: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

export function CustomerDetail({ customerId }: { customerId: string }) {
  const { activeOrganizationId } = useOrganization();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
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
        const [customerData, subscriptionData, invoiceData] = await Promise.all([
          billingService.getCustomer(activeOrganizationId!, customerId),
          billingService.listSubscriptions(activeOrganizationId!),
          billingService.listInvoices(activeOrganizationId!),
        ]);
        if (!cancelled) {
          setCustomer(customerData);
          setSubscriptions(subscriptionData.filter((s) => s.customer === customerId));
          setInvoices(invoiceData.filter((i) => i.customer === customerId));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load customer");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId, customerId]);

  const metadataEntries = useMemo(
    () => (customer ? Object.entries(customer.metadata) : []),
    [customer]
  );

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading customer...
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

  if (!customer) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        Customer not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={FrontendRoutes.dashboardRoutes.customers}
          className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Customers
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{customer.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Customer details and history.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Contact
          </h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 text-sm text-slate-700">
              <Mail size={16} className="text-slate-400" />
              {customer.email}
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-700">
              <User size={16} className="text-slate-400" />
              {customer.external_id}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Metadata
          </h2>
          {metadataEntries.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No metadata.</p>
          ) : (
            <dl className="mt-4 space-y-2">
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="flex justify-between text-sm">
                  <dt className="text-slate-500">{key}</dt>
                  <dd className="font-medium text-slate-900">{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Subscriptions</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {subscriptions.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-slate-500">
              No subscriptions for this customer.
            </li>
          )}
          {subscriptions.map((subscription) => (
            <li key={subscription.id} className="px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <Link
                    href={FrontendRoutes.dashboardRoutes.subscriptionDetail(subscription.id)}
                    className="text-sm font-medium text-slate-900 hover:underline"
                  >
                    {subscription.id.slice(-8).toUpperCase()}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {formatDate(subscription.current_period_start)} -{" "}
                    {formatDate(subscription.current_period_end)}
                  </p>
                </div>
                <StatusBadge status={subscription.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Invoices</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {invoices.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-slate-500">
              No invoices for this customer.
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
                    {new Intl.NumberFormat("en-NG", {
                      style: "currency",
                      currency: "NGN",
                    }).format(invoice.amount_due / 100)}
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
