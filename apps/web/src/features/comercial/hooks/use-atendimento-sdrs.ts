"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { AtendimentoSdr } from "@sales-hub/contracts";

export function useAtendimentoSdrs() {
  return useQuery({
    queryKey: ["metrics", "atendimento", "sdrs"],
    queryFn: () => apiClient.get<AtendimentoSdr[]>("/api/metrics/atendimento/sdrs"),
    staleTime: 10 * 60 * 1000,
  });
}
