"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { LeadsByCampaign } from "@sales-hub/contracts";

export interface LeadsByCampaignParams {
  startDate?: string;
  endDate?: string;
}

export function useLeadsByCampaign(params: LeadsByCampaignParams = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "funil", "leads-by-campaign", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<LeadsByCampaign>(
        `/api/metrics/funil/leads-by-campaign${q ? `?${q}` : ""}`,
      );
    },
  });
}
