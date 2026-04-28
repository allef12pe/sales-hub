import { useQuery } from "@tanstack/react-query";
import { type ListLeadsQuery, type ListLeadsResponse } from "@sales-hub/contracts";
import { apiClient } from "@/shared/api/client";

type UseLeadsParams = Partial<ListLeadsQuery>;

export function useLeads(params: UseLeadsParams = {}) {
  const { page = 1, pageSize = 25, search, statusId, etapaId, startDate, endDate } = params;

  return useQuery({
    queryKey: ["leads", { page, pageSize, search, statusId, etapaId, startDate, endDate }],
    queryFn: () =>
      apiClient.get<ListLeadsResponse>("/api/leads", {
        params: {
          page,
          pageSize,
          search,
          statusId,
          etapaId,
          startDate,
          endDate,
        },
      }),
    placeholderData: (prev) => prev, // mantém dados anteriores durante navegação de páginas
  });
}
