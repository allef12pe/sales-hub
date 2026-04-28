"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { PreVendasMetrics, MetricsQuery } from "@sales-hub/contracts";

export function usePreVendasMetrics(params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "prevendas", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<PreVendasMetrics>(`/api/metrics/prevendas${q ? `?${q}` : ""}`);
    },
  });
}
