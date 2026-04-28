"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ReuniaoDetail } from "@sales-hub/contracts";

export function useReuniao(id: string) {
  return useQuery({
    queryKey: ["reuniao", id],
    queryFn: () => apiClient.get<ReuniaoDetail>(`/api/reunioes/${id}`),
    enabled: !!id,
  });
}
