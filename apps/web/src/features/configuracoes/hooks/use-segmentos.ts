import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type {
  ListSegmentosResponse,
  SegmentoDetalhe,
  ListEntidadeAtributosResponse,
  UpsertSegmento,
} from "@sales-hub/contracts";

// ── List ──────────────────────────────────────────────────────────────────────

export function useSegmentosAdmin() {
  return useQuery({
    queryKey: ["segmentos", "admin"],
    queryFn: () => apiClient.get<ListSegmentosResponse>("/api/segmentos"),
    staleTime: 5 * 60 * 1000,
  });
}

// ── Detail ────────────────────────────────────────────────────────────────────

export function useSegmentoDetalhe(id: string | null) {
  return useQuery({
    queryKey: ["segmentos", "detalhe", id],
    queryFn: () => apiClient.get<SegmentoDetalhe>(`/api/segmentos/${id}`),
    enabled: !!id,
  });
}

// ── Atributos ─────────────────────────────────────────────────────────────────

export function useEntidadeAtributos(tipo: string) {
  return useQuery({
    queryKey: ["segmentos", "atributos", tipo],
    queryFn: () =>
      apiClient.get<ListEntidadeAtributosResponse>(`/api/segmentos/atributos?tipo=${tipo}`),
    staleTime: 10 * 60 * 1000,
  });
}

// ── Create ────────────────────────────────────────────────────────────────────

export function useCreateSegmento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpsertSegmento) => apiClient.post<SegmentoDetalhe>("/api/segmentos", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["segmentos"] }),
  });
}

// ── Update ────────────────────────────────────────────────────────────────────

export function useUpdateSegmento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpsertSegmento & { id: string }) =>
      apiClient.put<SegmentoDetalhe>(`/api/segmentos/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["segmentos"] }),
  });
}

// ── Delete ────────────────────────────────────────────────────────────────────

export function useDeleteSegmento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/segmentos/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["segmentos"] }),
  });
}
