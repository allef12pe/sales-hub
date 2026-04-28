"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ReuniaoDetail, UpdateReuniao } from "@sales-hub/contracts";

export function useUpdateReuniao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReuniao }) =>
      apiClient.patch<ReuniaoDetail>(`/api/reunioes/${id}`, data),
    onSuccess: (updated) => {
      // Invalida lista e detalhe específico
      queryClient.invalidateQueries({ queryKey: ["reunioes"] });
      queryClient.setQueryData(["reuniao", updated.id], updated);
    },
  });
}
