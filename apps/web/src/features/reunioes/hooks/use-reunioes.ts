"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ListReunioesResponse } from "@sales-hub/contracts";

export interface UseReunioesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  statusId?: string;
  startDate?: string;
  endDate?: string;
  closerId?: string;
  sdrId?: string;
  source?: string;
}

export function useReunioes(params: UseReunioesParams = {}) {
  const { page = 1, pageSize = 24, search, statusId, startDate, endDate, closerId, sdrId, source } = params;

  return useQuery({
    queryKey: ["reunioes", { page, pageSize, search, statusId, startDate, endDate, closerId, sdrId, source }],
    queryFn: () =>
      apiClient.get<ListReunioesResponse>("/api/reunioes", {
        params: {
          page: String(page),
          pageSize: String(pageSize),
          ...(search && { search }),
          ...(statusId && { statusId }),
          ...(startDate && { startDate }),
          ...(endDate && { endDate }),
          ...(closerId && { closerId }),
          ...(sdrId && { sdrId }),
          ...(source && { source }),
        },
      }),
    placeholderData: (prev) => prev,
  });
}
