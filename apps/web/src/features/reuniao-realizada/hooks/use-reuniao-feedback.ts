import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api/client";
import type {
  ListReunioesPendentesResponse,
  ReuniaoFeedbackResponse,
  ReuniaoFeedbackBody,
} from "@sales-hub/contracts";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const reuniaoFeedbackKeys = {
  pendentes: ["reunioes", "realizada", "pendentes"] as const,
  feedback: (id: string) => ["reunioes", id, "feedback"] as const,
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useReunioesPendentes() {
  return useQuery<ListReunioesPendentesResponse>({
    queryKey: reuniaoFeedbackKeys.pendentes,
    queryFn: () =>
      apiClient.get<ListReunioesPendentesResponse>("/api/reunioes/realizada/pendentes"),
  });
}

export function useReuniaoFeedback(reuniaoId: string | null) {
  return useQuery<ReuniaoFeedbackResponse>({
    queryKey: reuniaoFeedbackKeys.feedback(reuniaoId ?? ""),
    queryFn: () =>
      apiClient.get<ReuniaoFeedbackResponse>(`/api/reunioes/${reuniaoId}/feedback`),
    enabled: !!reuniaoId,
  });
}

export function useSaveReuniaoFeedback() {
  const queryClient = useQueryClient();

  return useMutation<
    { ok: boolean },
    Error,
    { reuniaoId: string; data: ReuniaoFeedbackBody }
  >({
    mutationFn: ({ reuniaoId, data }) =>
      apiClient.put<{ ok: boolean }>(`/api/reunioes/${reuniaoId}/feedback`, data),
    onSuccess: (_result, { reuniaoId }) => {
      void queryClient.invalidateQueries({
        queryKey: reuniaoFeedbackKeys.feedback(reuniaoId),
      });
      void queryClient.invalidateQueries({
        queryKey: reuniaoFeedbackKeys.pendentes,
      });
    },
  });
}
