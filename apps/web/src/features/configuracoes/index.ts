"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ListUsuariosResponse, TimeSummary, FuncaoSummary } from "@sales-hub/contracts";

export function useAdminUsuarios() {
  return useQuery({
    queryKey: ["admin", "usuarios"],
    queryFn: () => apiClient.get<ListUsuariosResponse>("/api/usuarios"),
  });
}

export function useAdminTimes() {
  return useQuery({
    queryKey: ["admin", "times"],
    queryFn: () => apiClient.get<{ data: TimeSummary[] }>("/api/usuarios/times"),
  });
}

export function useAdminFuncoes() {
  return useQuery({
    queryKey: ["admin", "funcoes"],
    queryFn: () => apiClient.get<{ data: FuncaoSummary[] }>("/api/usuarios/funcoes"),
  });
}
