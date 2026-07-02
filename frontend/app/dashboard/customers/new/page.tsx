"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { billingService } from "@/lib/api/services/BillingService";
import FrontendRoutes from "@/lib/api/FrontendRoutes";

export default function NewCustomerPage() {
  const router = useRouter();
  const { activeOrganizationId } = useOrganization();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [externalId, setExternalId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeOrganizationId) {
      setError("No organization selected.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await billingService.createCustomer(activeOrganizationId, {
        name,
        email,
        external_id: externalId || email,
      });
      router.push(FrontendRoutes.dashboardRoutes.customers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create customer.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={FrontendRoutes.dashboardRoutes.customers}
          className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Add customer</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create a new customer record for billing.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Name
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="form-control mt-1"
            placeholder="Customer name"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="form-control mt-1"
            placeholder="customer@example.com"
          />
        </div>

        <div>
          <label htmlFor="external-id" className="block text-sm font-medium text-slate-700">
            External ID
          </label>
          <input
            id="external-id"
            type="text"
            value={externalId}
            onChange={(e) => setExternalId(e.target.value)}
            className="form-control mt-1"
            placeholder="Optional reference from your system"
          />
          <p className="mt-1 text-xs text-slate-500">
            Leave blank to use the email address.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href={FrontendRoutes.dashboardRoutes.customers}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isSubmitting ? "Creating..." : "Create customer"}
          </button>
        </div>
      </form>
    </div>
  );
}
