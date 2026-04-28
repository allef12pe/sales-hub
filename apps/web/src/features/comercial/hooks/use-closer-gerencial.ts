"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { CloserGerencialMetrics, MetricsQuery } from "@sales-hub/contracts";

export function useCloserGerencial(params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "closer", "gerencial", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<CloserGerencialMetrics>(
        `/api/metrics/closer/gerencial${q ? `?${q}` : ""}`,
      );
    },
  });
}
