import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type { PreVendasWeekly, CloserWeekly } from "@sales-hub/contracts";

export type WeeklyParams = {
  startDate?: string;
  endDate?: string;
};

export function usePreVendasWeekly(params: WeeklyParams = {}) {
  return useQuery({
    queryKey: ["metrics", "prevendas", "weekly", params],
    queryFn: () =>
      apiClient.get<PreVendasWeekly>("/api/metrics/prevendas/weekly", { params }),
  });
}

export function useCloserWeekly(params: WeeklyParams = {}) {
  return useQuery({
    queryKey: ["metrics", "closer", "weekly", params],
    queryFn: () =>
      apiClient.get<CloserWeekly>("/api/metrics/closer/weekly", { params }),
  });
}
