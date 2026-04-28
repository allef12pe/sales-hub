"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { SdrIndividualMetrics, MetricsQuery } from "@sales-hub/contracts";

export function useSdrIndividual(userId: string, params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "sdr", userId, { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<SdrIndividualMetrics>(
        `/api/metrics/prevendas/individual/${userId}${q ? `?${q}` : ""}`,
      );
    },
    enabled: !!userId,
  });
}
