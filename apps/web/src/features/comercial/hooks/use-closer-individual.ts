"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { CloserIndividualMetrics, MetricsQuery } from "@sales-hub/contracts";

export function useCloserIndividual(userId: string, params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "closer", userId, { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<CloserIndividualMetrics>(
        `/api/metrics/closer/individual/${userId}${q ? `?${q}` : ""}`,
      );
    },
    enabled: !!userId,
  });
}
