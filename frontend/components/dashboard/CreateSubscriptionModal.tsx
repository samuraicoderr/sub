"use client";

import { useMemo, useState } from "react";
import {
  useCustomers,
  usePlans,
  useSettlementBanks,
  useCreateSubscription,
} from "@/lib/api/query";
import type {
  PlanInterval,
  Subscription,
} from "@/lib/api/types/billing.types";

interface CreateSubscriptionModalProps {
  organizationId: string;
  onClose: () => void;
}

const INTERVALS: PlanInterval[] = ["weekly", "monthly", "annual", "custom"];

function toKobo(naira: string): number {
  const value = parseFloat(naira);
  if (Number.isNaN(value)) return 0;
  return Math.round(value * 100);
}

export function CreateSubscriptionModal({
  organizationId,
  onClose,
}: CreateSubscriptionModalProps) {
  const { data: customers = [] } = useCustomers(organizationId);
  const { data: plans = [] } = usePlans(organizationId);
  const { data: settlementBanks = [] } = useSettlementBanks(organizationId);
  const createSubscription = useCreateSubscription();

  const [customerId, setCustomerId] = useState("");
  const [planId, setPlanId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("NGN");
  const [interval, setInterval] = useState<PlanInterval>("monthly");
  const [intervalCount, setIntervalCount] = useState(1);
  const [settlementBankId, setSettlementBankId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === planId),
    [plans, planId],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    const payload: Partial<Subscription> = {
      customer: customerId,
      plan: planId || null,
      currency,
    };

    if (selectedPlan) {
      payload.plan = selectedPlan.id;
    } else {
      if (!amount || toKobo(amount) <= 0) {
        setError("Please enter a valid amount.");
        return;
      }
      if (!interval || intervalCount < 1) {
        setError("Please select a valid billing interval.");
        return;
      }
      payload.amount = toKobo(amount);
      payload.interval = interval;
      payload.interval_count = intervalCount;
    }

    if (settlementBankId) {
      payload.settlement_bank = { settlement_bank_id: settlementBankId };
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await createSubscription.mutateAsync({
        organizationId,
        payload,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create subscription. Make sure settlement bank settings allow subscription creation.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          Create subscription
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Start a checkout authorization for a customer.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="subscription-customer"
              className="block text-sm font-medium text-slate-700"
            >
              Customer
            </label>
            <select
              id="subscription-customer"
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="form-control mt-1"
            >
              <option value="">Select a customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name || customer.email || customer.external_id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="subscription-plan"
              className="block text-sm font-medium text-slate-700"
            >
              Plan (optional)
            </label>
            <select
              id="subscription-plan"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="form-control mt-1"
            >
              <option value="">Custom amount</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} — {(plan.amount / 100).toFixed(2)} {plan.currency}{" "}
                  / {plan.interval}
                </option>
              ))}
            </select>
          </div>

          {selectedPlan ? (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-600">
              Billing terms pulled from{" "}
              <span className="font-medium text-slate-900">
                {selectedPlan.name}
              </span>
              : {(selectedPlan.amount / 100).toFixed(2)} {selectedPlan.currency}{" "}
              every {selectedPlan.interval_count} {selectedPlan.interval}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="subscription-amount"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Amount ({currency})
                  </label>
                  <input
                    id="subscription-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    required={!selectedPlan}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="form-control mt-1"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label
                    htmlFor="subscription-currency"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Currency
                  </label>
                  <input
                    id="subscription-currency"
                    type="text"
                    required={!selectedPlan}
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="form-control mt-1"
                    placeholder="NGN"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="subscription-interval"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Billing interval
                  </label>
                  <select
                    id="subscription-interval"
                    value={interval}
                    onChange={(e) =>
                      setInterval(e.target.value as PlanInterval)
                    }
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
                  <label
                    htmlFor="subscription-interval-count"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Interval count
                  </label>
                  <input
                    id="subscription-interval-count"
                    type="number"
                    min="1"
                    required={!selectedPlan}
                    value={intervalCount}
                    onChange={(e) =>
                      setIntervalCount(parseInt(e.target.value, 10) || 1)
                    }
                    className="form-control mt-1"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="subscription-settlement-bank"
              className="block text-sm font-medium text-slate-700"
            >
              Settlement bank (optional)
            </label>
            <select
              id="subscription-settlement-bank"
              value={settlementBankId}
              onChange={(e) => setSettlementBankId(e.target.value)}
              className="form-control mt-1"
            >
              <option value="">Use plan or organization default</option>
              {settlementBanks.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.name} — {bank.account_number} ({bank.bank_code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {isSubmitting ? "Creating..." : "Create subscription"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
