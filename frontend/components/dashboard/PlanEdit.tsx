"use client";

import { useEffect, useState } from "react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { billingService } from "@/lib/api/services/BillingService";
import { PlanForm } from "@/components/dashboard/PlanForm";
import type { Plan } from "@/lib/api/types/billing.types";

export function PlanEdit({ planId }: { planId: string }) {
  const { activeOrganizationId } = useOrganization();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrganizationId) return;

    let cancelled = false;

    async function loadPlan() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await billingService.getPlan(activeOrganizationId!, planId);
        if (!cancelled) setPlan(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load plan");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadPlan();
    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId, planId]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading plan...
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

  return <PlanForm plan={plan} />;
}
