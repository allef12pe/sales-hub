"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { VendaDetail } from "@sales-hub/contracts";

export function useVenda(id: string) {
  return useQuery({
    queryKey: ["venda", id],
    queryFn: () => apiClient.get<VendaDetail>(`/api/vendas/${id}`),
    enabled: !!id,
  });
}
