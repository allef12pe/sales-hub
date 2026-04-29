"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { FunilDashboard } from "@sales-hub/contracts";

export interface FunilDashboardParams {
  startDate?: string;
  endDate?: string;
}

export function useFunilDashboard(params: FunilDashboardParams = {}) {
  const { startDate, endDate } = params;

  return useQuery({
    queryKey: ["metrics", "funil", "dashboard", { startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const q = qs.toString();
      return apiClient.get<FunilDashboard>(
        `/api/metrics/funil/dashboard${q ? `?${q}` : ""}`,
      );
    },
  });
}
