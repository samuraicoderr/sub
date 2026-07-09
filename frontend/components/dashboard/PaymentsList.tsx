"use client";

import { TableSkeleton } from "./TableSkeleton";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { usePayments } from "@/lib/api/query";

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
    succeeded: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

export function PaymentsList() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: payments = [],
    isLoading,
    error,
  } = usePayments(activeOrganizationId);

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error ? error.message : "Failed to load payments"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Payments</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track payment transactions.
        </p>
      </div>

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {payments.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No payments found.
          </div>
        ) : (
          payments.map((payment) => (
            <div key={payment.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-slate-900">
                  {formatCurrency(payment.amount)}
                </span>
                <StatusBadge status={payment.status} />
              </div>
              <div className="text-sm text-slate-600 mb-1">
                Ref: {payment.nomba_reference}
              </div>
              <div className="text-sm text-slate-500 flex justify-between">
                <span>ID: {payment.id.slice(-8).toUpperCase()}</span>
                <span>{formatDate(payment.paid_at)}</span>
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
                Payment
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Reference
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Paid at
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {payments.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No payments found.
                </td>
              </tr>
            )}
            {payments.map((payment) => (
              <tr key={payment.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  {payment.id.slice(-8).toUpperCase()}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <StatusBadge status={payment.status} />
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {payment.nomba_reference}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(payment.paid_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium text-slate-900">
                  {formatCurrency(payment.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
