"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { CustosDashboard } from "@sales-hub/contracts";

export interface CustosDashboardParams {
  startDate?: string;
  endDate?: string;
  campaign?: string;
  adset?: string;
  ad?: string;
  granularity?: "day" | "week" | "month";
}

export function useCustosDashboard(params: CustosDashboardParams = {}) {
  const { startDate, endDate, campaign, adset, ad, granularity } = params;

  return useQuery({
    queryKey: ["metrics", "custos", "dashboard", { startDate, endDate, campaign, adset, ad, granularity }],
    queryFn: () =>
      apiClient.get<CustosDashboard>("/api/metrics/custos/dashboard", {
        params: {
          startDate,
          endDate,
          campaign,
          adset,
          ad,
          granularity,
        },
      }),
  });
}
