"use client";

import { TableSkeleton } from "./TableSkeleton";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { useInvoices } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";

function formatCurrency(amount: number, currency = "NGN"): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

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
    paid: "bg-emerald-100 text-emerald-700",
    open: "bg-blue-100 text-blue-700",
    void: "bg-slate-100 text-slate-600",
    draft: "bg-slate-100 text-slate-600",
    uncollectible: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

export function InvoicesList() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: invoices = [],
    isLoading,
    error,
  } = useInvoices(activeOrganizationId);

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error ? error.message : "Failed to load invoices"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Invoices</h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage customer invoices.
        </p>
      </div>

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {invoices.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No invoices found.
          </div>
        ) : (
          invoices.map((invoice) => (
            <div key={invoice.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <Link
                  href={FrontendRoutes.dashboardRoutes.invoiceDetail(invoice.id)}
                  className="font-medium text-slate-900 hover:underline"
                >
                  {formatCurrency(invoice.amount_due)}
                </Link>
                <StatusBadge status={invoice.status} />
              </div>
              <div className="text-sm text-slate-600 mb-1 flex justify-between">
                <span>Invoice: {invoice.id.slice(-8).toUpperCase()}</span>
                <span>Due: {formatDate(invoice.due_date)}</span>
              </div>
              <div className="text-sm text-slate-500">
                Paid: {formatDate(invoice.paid_at)}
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
                Invoice
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Due date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Paid at
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Amount due
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {invoices.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No invoices found.
                </td>
              </tr>
            )}
            {invoices.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.invoiceDetail(
                      invoice.id,
                    )}
                    className="hover:underline"
                  >
                    {invoice.id.slice(-8).toUpperCase()}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <StatusBadge status={invoice.status} />
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(invoice.due_date)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(invoice.paid_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium text-slate-900">
                  {formatCurrency(invoice.amount_due)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
