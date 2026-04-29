"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type { LeadsFilters } from "@sales-hub/contracts";

export function useLeadsFilters() {
  return useQuery({
    queryKey: ["metrics", "leads", "filters"],
    queryFn: () => apiClient.get<LeadsFilters>("/api/metrics/leads/filters"),
    staleTime: 10 * 60 * 1000, // 10 min — distinct values rarely change
  });
}
