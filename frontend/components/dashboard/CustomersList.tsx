"use client";

import { TableSkeleton } from "./TableSkeleton";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { useCustomers } from "@/lib/api/query";
import FrontendRoutes from "@/lib/api/FrontendRoutes";

export function CustomersList() {
  const { activeOrganizationId } = useOrganization();
  const {
    data: customers = [],
    isLoading,
    error,
  } = useCustomers(activeOrganizationId);

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error instanceof Error ? error.message : "Failed to load customers"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your subscribers and their billing details.
          </p>
        </div>
        <button className="rounded-full bg-[#c5f045] px-4 py-2 text-sm font-medium text-slate-900 font-bold hover:bg-[#b0d938] transition-colors">
          Add customer
        </button>
      </div>

      {/* Mobile Card View */}
      <div className="block md:hidden space-y-4">
        {customers.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No customers found.
          </div>
        ) : (
          customers.map((customer) => (
            <div key={customer.id} className="rounded-md border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <Link
                  href={FrontendRoutes.dashboardRoutes.customerDetail(customer.id)}
                  className="font-medium text-slate-900 hover:underline"
                >
                  {customer.name}
                </Link>
                <span className="text-xs text-slate-500">
                  {new Date(customer.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="text-sm text-slate-600 mb-1">{customer.email}</div>
              <div className="text-sm text-slate-500">ID: {customer.external_id}</div>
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
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                External ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Added
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {customers.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No customers found.
                </td>
              </tr>
            )}
            {customers.map((customer) => (
              <tr key={customer.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={FrontendRoutes.dashboardRoutes.customerDetail(
                      customer.id,
                    )}
                    className="hover:underline"
                  >
                    {customer.name}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {customer.email}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {customer.external_id}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {new Date(customer.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
