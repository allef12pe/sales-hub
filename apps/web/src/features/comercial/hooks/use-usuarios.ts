"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ListUsuariosResponse } from "@sales-hub/contracts";

export function useUsuarios(funcao?: string) {
  return useQuery({
    queryKey: ["usuarios", { funcao }],
    queryFn: () => {
      const qs = funcao ? `?funcao=${encodeURIComponent(funcao)}` : "";
      return apiClient.get<ListUsuariosResponse>(`/api/usuarios${qs}`);
    },
  });
}
