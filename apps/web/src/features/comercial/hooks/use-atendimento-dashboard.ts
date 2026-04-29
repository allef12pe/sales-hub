"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { AtendimentoDashboard } from "@sales-hub/contracts";

export interface AtendimentoDashboardParams {
  startDate?: string;
  endDate?: string;
  sdrId?: number;
}

export function useAtendimentoDashboard(params: AtendimentoDashboardParams = {}) {
  const { startDate, endDate, sdrId } = params;

  return useQuery({
    queryKey: ["metrics", "atendimento", "dashboard", { startDate, endDate, sdrId }],
    queryFn: () =>
      apiClient.get<AtendimentoDashboard>("/api/metrics/atendimento/dashboard", {
        params: {
          startDate,
          endDate,
          sdrId: sdrId !== undefined ? String(sdrId) : undefined,
        },
      }),
  });
}
