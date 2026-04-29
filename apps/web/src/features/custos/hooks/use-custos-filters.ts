"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { CustosFilters } from "@sales-hub/contracts";

export function useCustosFilters(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ["metrics", "custos", "filters", { startDate, endDate }],
    queryFn: () =>
      apiClient.get<CustosFilters>("/api/metrics/custos/filters", {
        params: { startDate, endDate },
      }),
    staleTime: 5 * 60 * 1000,
  });
}
