"use client";

import { useEffect, useMemo, useState } from "react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import OperationsService from "@/lib/api/services/OperationsService";
import {
  financialReport as fallbackFinancialReport,
  operationsData as fallbackOperationsData,
  productivityReport as fallbackProductivityReport,
} from "@/lib/operations/mock-data";
import type {
  FinancialReport,
  OperationsData,
  ProductivityReport,
} from "@/lib/operations/types";

type LoadState = {
  isLoading: boolean;
  isFallback: boolean;
  error: string | null;
};

type OperationsState = LoadState & {
  data: OperationsData;
  productivityReport: ProductivityReport;
  financialReport: FinancialReport;
};

export function useOperationsData(): OperationsState {
  const { activeOrganizationId, isLoading: organizationLoading } = useOrganization();
  const [data, setData] = useState<OperationsData>(fallbackOperationsData);
  const [productivityReport, setProductivityReport] = useState<ProductivityReport>(
    fallbackProductivityReport
  );
  const [financialReport, setFinancialReport] = useState<FinancialReport>(
    fallbackFinancialReport
  );
  const [state, setState] = useState<LoadState>({
    isLoading: true,
    isFallback: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (organizationLoading) {
        return;
      }

      if (!activeOrganizationId) {
        setData(fallbackOperationsData);
        setProductivityReport(fallbackProductivityReport);
        setFinancialReport(fallbackFinancialReport);
        setState({
          isLoading: false,
          isFallback: true,
          error: "Create or select an organization before loading workspace data.",
        });
        return;
      }

      setState({ isLoading: true, isFallback: true, error: null });

      try {
        const [
          summary,
          projects,
          chapters,
          artifacts,
          logs,
          payments,
          paymentEntries,
          payoutBatches,
          team,
          loadedProductivityReport,
          loadedFinancialReport,
        ] = await Promise.all([
          OperationsService.summary(activeOrganizationId),
          OperationsService.projects(activeOrganizationId),
          OperationsService.chapters(activeOrganizationId),
          OperationsService.artifacts(activeOrganizationId),
          OperationsService.logs(),
          OperationsService.payments(),
          OperationsService.paymentEntries(activeOrganizationId),
          OperationsService.payoutBatches(activeOrganizationId),
          OperationsService.team(),
          OperationsService.productivityReport(),
          OperationsService.financialReport(),
        ]);

        if (cancelled) return;

        setData({ summary, projects, chapters, artifacts, logs, payments, paymentEntries, payoutBatches, team });
        setProductivityReport(loadedProductivityReport);
        setFinancialReport(loadedFinancialReport);
        setState({ isLoading: false, isFallback: false, error: null });
      } catch (error) {
        if (cancelled) return;

        setData(fallbackOperationsData);
        setProductivityReport(fallbackProductivityReport);
        setFinancialReport(fallbackFinancialReport);
        setState({
          isLoading: false,
          isFallback: true,
          error: error instanceof Error ? error.message : "Operations API is unavailable.",
        });
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId, organizationLoading]);

  return useMemo(
    () => ({
      data,
      productivityReport,
      financialReport,
      ...state,
    }),
    [data, financialReport, productivityReport, state]
  );
}
