import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { MetaAdsResponse } from "@sales-hub/contracts";

export interface UseMetaAdsParams {
  /** YYYY-MM-DD */
  dateFrom: string;
  /** YYYY-MM-DD */
  dateTo: string;
}

export function useMetaAds(params: UseMetaAdsParams) {
  return useQuery({
    queryKey: ["meta-ads", "insights", params],
    queryFn: () =>
      apiClient.post<MetaAdsResponse>("/api/meta-ads/insights", params),
    // Meta API é caro — cache mais agressivo
    staleTime: 1000 * 60 * 5, // 5min
    enabled: !!params.dateFrom && !!params.dateTo,
  });
}
