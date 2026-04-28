"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { AtendimentoMetrics, MetricsQuery } from "@sales-hub/contracts";

export function useAtendimentoMetrics(params: MetricsQuery = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "atendimento", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<AtendimentoMetrics>(`/api/metrics/atendimento${q ? `?${q}` : ""}`);
    },
  });
}
