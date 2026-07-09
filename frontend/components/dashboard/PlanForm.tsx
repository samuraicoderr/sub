"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { billingService } from "@/lib/api/services/BillingService";
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import { useSettlementBanks } from "@/lib/api/query";
import type { Plan, PlanInterval } from "@/lib/api/types/billing.types";

const INTERVALS: PlanInterval[] = ["weekly", "monthly", "annual", "custom"];

function toKobo(naira: string): number {
  const value = parseFloat(naira);
  if (Number.isNaN(value)) return 0;
  return Math.round(value * 100);
}

function fromKobo(kobo: number): string {
  return (kobo / 100).toFixed(2);
}

interface PlanFormProps {
  plan?: Plan | null;
}

export function PlanForm({ plan }: PlanFormProps) {
  const router = useRouter();
  const { activeOrganizationId } = useOrganization();
  const isEditing = Boolean(plan);
  const { data: settlementBanks = [] } =
    useSettlementBanks(activeOrganizationId);

  const [name, setName] = useState(plan?.name ?? "");
  const [amount, setAmount] = useState(plan ? fromKobo(plan.amount) : "");
  const [currency, setCurrency] = useState(plan?.currency ?? "NGN");
  const [interval, setInterval] = useState<PlanInterval>(plan?.interval ?? "monthly");
  const [intervalCount, setIntervalCount] = useState<number | "">(plan?.interval_count ?? 1);
  const [trialDays, setTrialDays] = useState<number | "">(plan?.trial_period_days ?? 0);
  const [isActive, setIsActive] = useState(plan?.is_active ?? true);
  const [settlementBankId, setSettlementBankId] = useState(
    plan?.settlement_bank_id ?? "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeOrganizationId) {
      setError("No organization selected.");
      return;
    }

    const payload: Partial<Plan> = {
      name,
      amount: toKobo(amount),
      currency,
      interval,
      interval_count: typeof intervalCount === "string" ? 1 : intervalCount,
      trial_period_days: typeof trialDays === "string" ? 0 : trialDays,
      is_active: isActive,
      settlement_bank_id: settlementBankId || null,
    };

    setIsSubmitting(true);
    setError(null);

    try {
      if (plan) {
        await billingService.updatePlan(activeOrganizationId, plan.id, payload);
      } else {
        await billingService.createPlan(activeOrganizationId, payload);
      }
      router.push(FrontendRoutes.dashboardRoutes.plans);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save plan.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={FrontendRoutes.dashboardRoutes.plans}
          className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Plans
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          {isEditing ? "Edit plan" : "Create plan"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Define how much and how often customers are billed.
        </p>
      </div>

      {error && (
        <div className="rounded-full border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-md border border-slate-200 bg-white p-6"
      >
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-slate-700"
          >
            Plan name
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="form-control mt-1"
            placeholder="Pro"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="amount"
              className="block text-sm font-medium text-slate-700"
            >
              Amount ({currency})
            </label>
            <input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="form-control mt-1"
              placeholder="0.00"
            />
          </div>

          <div>
            <label
              htmlFor="currency"
              className="block text-sm font-medium text-slate-700"
            >
              Currency
            </label>
            <input
              id="currency"
              type="text"
              required
              disabled
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="form-control mt-1 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed"
              placeholder="NGN"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="interval"
              className="block text-sm font-medium text-slate-700"
            >
              Billing interval
            </label>
            <select
              id="interval"
              value={interval}
              onChange={(e) => setInterval(e.target.value as PlanInterval)}
              className="form-control mt-1"
            >
              {INTERVALS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="interval-count" className="block text-sm font-medium text-slate-700">
              Interval count
            </label>
            <input
              id="interval-count"
              type="number"
              min="1"
              required
              value={intervalCount}
              onChange={(e) => setIntervalCount(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="trial-days"
            className="block text-sm font-medium text-slate-700"
          >
            Trial period (days)
          </label>
          <input
            id="trial-days"
            type="number"
            min="0"
            value={trialDays}
            onChange={(e) => setTrialDays(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
            className="form-control mt-1"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="is-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          <label
            htmlFor="is-active"
            className="text-sm font-medium text-slate-700"
          >
            Active
          </label>
        </div>

        <div>
          <label
            htmlFor="settlement-bank"
            className="block text-sm font-medium text-slate-700"
          >
            Settlement bank (optional)
          </label>
          <select
            id="settlement-bank"
            value={settlementBankId}
            onChange={(e) => setSettlementBankId(e.target.value)}
            className="form-control mt-1"
          >
            <option value="">Use organization default</option>
            {settlementBanks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name} — {bank.account_number} ({bank.bank_code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href={FrontendRoutes.dashboardRoutes.plans}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-[#c5f045] px-4 py-2 text-sm font-medium text-slate-900 font-bold hover:bg-[#b0d938] disabled:opacity-60 transition-colors"
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Update plan"
                : "Create plan"}
          </button>
        </div>
      </form>
    </div>
  );
}
