import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type { ListPermissoesResponse, BatchPermissoes, ListSegmentosResponse } from "@sales-hub/contracts";

// ── GET permissões por tipo ───────────────────────────────────────────────────

export function usePermissoesByTipo(tipo: string) {
  return useQuery<ListPermissoesResponse>({
    queryKey: ["permissoes", tipo],
    queryFn: () =>
      apiClient.get<ListPermissoesResponse>(`/api/permissoes`, {
        params: { tipo },
      }),
    enabled: !!tipo,
    staleTime: 30_000,
  });
}

// ── GET segmentos ─────────────────────────────────────────────────────────────

export function useSegmentos() {
  return useQuery<ListSegmentosResponse>({
    queryKey: ["segmentos"],
    queryFn: () => apiClient.get<ListSegmentosResponse>("/api/permissoes/segmentos"),
    staleTime: 60_000,
  });
}

// ── PUT batch ────────────────────────────────────────────────────────────────

export function useBatchPermissoes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: BatchPermissoes) =>
      apiClient.put<void>("/api/permissoes", dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["permissoes", variables.permissao] });
    },
  });
}
