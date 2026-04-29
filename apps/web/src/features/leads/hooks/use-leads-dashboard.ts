"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type { LeadsDashboard } from "@sales-hub/contracts";

export interface LeadsDashboardParams {
  startDate?: string;
  endDate?: string;
  campaign?: string;
  source?: string;
}

export function useLeadsDashboard(params: LeadsDashboardParams = {}) {
  const { startDate, endDate, campaign, source } = params;

  return useQuery({
    queryKey: ["metrics", "leads", "dashboard", { startDate, endDate, campaign, source }],
    queryFn: () =>
      apiClient.get<LeadsDashboard>("/api/metrics/leads/dashboard", {
        params: {
          startDate,
          endDate,
          campaign,
          source,
        },
      }),
  });
}
