import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type {
  ListFunilLeadStatusesResponse,
  ListReuniaoStatusesResponse,
  ListWonStatusesResponse,
} from "@sales-hub/contracts";

// ── Lead Statuses ─────────────────────────────────────────────────────────────

export function useLeadStatuses() {
  return useQuery({
    queryKey: ["funil", "lead-statuses"],
    queryFn: () => apiClient.get<ListFunilLeadStatusesResponse>("/api/funil/lead-statuses"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateLeadStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { nome: string; descricao?: string | null }) =>
      apiClient.post("/api/funil/lead-statuses", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "lead-statuses"] }),
  });
}

export function useUpdateLeadStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; nome: string; descricao?: string | null }) =>
      apiClient.put(`/api/funil/lead-statuses/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "lead-statuses"] }),
  });
}

export function useDeleteLeadStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/funil/lead-statuses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "lead-statuses"] }),
  });
}

export function useReorderLeadStatuses() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      apiClient.put("/api/funil/lead-statuses/reorder", { ids }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "lead-statuses"] }),
  });
}

// ── Reuniao Statuses ──────────────────────────────────────────────────────────

export function useReuniaoStatuses() {
  return useQuery({
    queryKey: ["funil", "reuniao-statuses"],
    queryFn: () => apiClient.get<ListReuniaoStatusesResponse>("/api/funil/reuniao-statuses"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateReuniaoStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { label: string }) =>
      apiClient.post("/api/funil/reuniao-statuses", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "reuniao-statuses"] }),
  });
}

export function useUpdateReuniaoStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; label: string }) =>
      apiClient.put(`/api/funil/reuniao-statuses/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "reuniao-statuses"] }),
  });
}

export function useDeleteReuniaoStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/funil/reuniao-statuses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "reuniao-statuses"] }),
  });
}

export function useReorderReuniaoStatuses() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      apiClient.put("/api/funil/reuniao-statuses/reorder", { ids }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "reuniao-statuses"] }),
  });
}

// ── Won Statuses ──────────────────────────────────────────────────────────────

export function useWonStatuses() {
  return useQuery({
    queryKey: ["funil", "won-statuses"],
    queryFn: () => apiClient.get<ListWonStatusesResponse>("/api/funil/won-statuses"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateWonStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { nome: string }) =>
      apiClient.post("/api/funil/won-statuses", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "won-statuses"] }),
  });
}

export function useUpdateWonStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; nome: string }) =>
      apiClient.put(`/api/funil/won-statuses/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "won-statuses"] }),
  });
}

export function useDeleteWonStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/funil/won-statuses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "won-statuses"] }),
  });
}

export function useReorderWonStatuses() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      apiClient.put("/api/funil/won-statuses/reorder", { ids }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funil", "won-statuses"] }),
  });
}
