"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { LeadsMetrics, MetricsQuery } from "@sales-hub/contracts";

export function useLeadsMetrics(params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "leads", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<LeadsMetrics>(`/api/metrics/leads${q ? `?${q}` : ""}`);
    },
  });
}
