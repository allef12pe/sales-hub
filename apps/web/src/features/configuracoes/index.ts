"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type {
  Colaborador,
  CreateColaborador,
  CreateFeriado,
  CreateMeta,
  CreateTime,
  Feriado,
  FuncaoSummary,
  ImportColaborador,
  ListFeriadosQuery,
  ListMetasQuery,
  ListUsuariosResponse,
  Meta,
  NutshellUserPreview,
  TimeAdmin,
  TimeSummary,
  UpdateColaborador,
  UpdateFeriado,
  UpdateMeta,
  UpdateTime,
} from "@sales-hub/contracts";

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

// ─── Metas ───────────────────────────────────────────────────────────────

export function useAdminMetas(filters: ListMetasQuery = {}) {
  return useQuery({
    queryKey: ["admin", "metas", filters],
    queryFn: () =>
      apiClient.get<Meta[]>("/api/metas", { params: filters as Record<string, string> }),
  });
}

export function useCreateMeta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMeta) => apiClient.post<Meta>("/api/metas", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "metas"] }),
  });
}

export function useUpdateMeta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMeta }) =>
      apiClient.put<Meta>(`/api/metas/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "metas"] }),
  });
}

export function useDeleteMeta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete<{ ok: true }>(`/api/metas/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "metas"] }),
  });
}

// ─── Colaboradores ──────────────────────────────────────────────────────

export function useColaboradores() {
  return useQuery({
    queryKey: ["admin", "colaboradores"],
    queryFn: () => apiClient.get<Colaborador[]>("/api/colaboradores"),
  });
}

export function useNutshellLookup() {
  return useMutation({
    mutationFn: (email: string) =>
      apiClient.get<NutshellUserPreview>("/api/colaboradores/nutshell-lookup", {
        params: { email },
      }),
  });
}

export function useCreateColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateColaborador) => apiClient.post<Colaborador>("/api/colaboradores", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "colaboradores"] }),
  });
}

export function useImportColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ImportColaborador) =>
      apiClient.post<Colaborador>("/api/colaboradores/importar", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "colaboradores"] }),
  });
}

export function useExportColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post<Colaborador>(`/api/colaboradores/${id}/exportar`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "colaboradores"] }),
  });
}

export function useUpdateColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateColaborador }) =>
      apiClient.put<Colaborador>(`/api/colaboradores/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "colaboradores"] }),
  });
}

export function useDeleteColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<{ ok: true; nutshellMode?: "deleted" | "disabled" }>(`/api/colaboradores/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "colaboradores"] }),
  });
}

// ─── Times CRUD ─────────────────────────────────────────────────────────

export function useTimesAdmin() {
  return useQuery({
    queryKey: ["admin", "times-crud"],
    queryFn: () => apiClient.get<TimeAdmin[]>("/api/times"),
  });
}

/**
 * Optimistic helpers — atualizam o cache localmente após mutation,
 * evitando refetch do `/api/usuarios/times` (que faz JOIN pesado de membros).
 * Os dropdowns que usam `useAdminTimes` revalidam no próximo focus/mount.
 */

export function useCreateTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTime) => apiClient.post<TimeAdmin>("/api/times", data),
    onSuccess: (created) => {
      qc.setQueryData<TimeAdmin[]>(["admin", "times-crud"], (old) => [...(old ?? []), created]);
      // Marca stale (sem refetch agora) — refeta no próximo mount/focus
      qc.invalidateQueries({ queryKey: ["admin", "times"], refetchType: "none" });
    },
  });
}

export function useUpdateTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTime }) =>
      apiClient.put<TimeAdmin>(`/api/times/${id}`, data),
    onSuccess: (updated) => {
      qc.setQueryData<TimeAdmin[]>(["admin", "times-crud"], (old) =>
        old ? old.map((t) => (t.id === updated.id ? updated : t)) : old,
      );
      qc.invalidateQueries({ queryKey: ["admin", "times"], refetchType: "none" });
    },
  });
}

export function useTimeMembros(timeId: string | null) {
  return useQuery({
    queryKey: ["admin", "time-membros", timeId],
    queryFn: () =>
      apiClient.get<{ usuarioIds: string[] }>(`/api/times/${timeId}/membros`),
    enabled: !!timeId,
  });
}

export function useRemoveUsuariosFromTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ timeId, usuarioIds }: { timeId: string; usuarioIds: string[] }) =>
      apiClient.post<{ ok: true; total: number; removidos: number; naoEramMembros: number }>(
        `/api/times/${timeId}/membros/remove`,
        { usuarioIds },
      ),
    onSuccess: (result, vars) => {
      qc.setQueryData<TimeAdmin[]>(["admin", "times-crud"], (old) =>
        old
          ? old.map((t) =>
              t.id === vars.timeId ? { ...t, membrosCount: Math.max(0, t.membrosCount - result.removidos) } : t,
            )
          : old,
      );
      qc.invalidateQueries({ queryKey: ["admin", "time-membros", vars.timeId] });
      qc.invalidateQueries({ queryKey: ["admin", "times"], refetchType: "none" });
      qc.invalidateQueries({ queryKey: ["admin", "colaboradores"], refetchType: "none" });
    },
  });
}

export function useAssignUsuariosToTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ timeId, usuarioIds }: { timeId: string; usuarioIds: string[] }) =>
      apiClient.post<{ ok: true; total: number; inseridos: number; jaExistiam: number; naoEncontrados: number }>(
        `/api/times/${timeId}/membros`,
        { usuarioIds },
      ),
    onSuccess: (result, vars) => {
      // Atualiza membrosCount otimisticamente sem refetch pesado
      qc.setQueryData<TimeAdmin[]>(["admin", "times-crud"], (old) =>
        old
          ? old.map((t) =>
              t.id === vars.timeId ? { ...t, membrosCount: t.membrosCount + result.inseridos } : t,
            )
          : old,
      );
      qc.invalidateQueries({ queryKey: ["admin", "times"], refetchType: "none" });
      qc.invalidateQueries({ queryKey: ["admin", "colaboradores"], refetchType: "none" });
    },
  });
}

export function useDeleteTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) =>
      apiClient.delete<{ ok: true; membrosRemovidos: number }>(
        `/api/times/${id}${force ? "?force=true" : ""}`,
      ),
    onSuccess: (_data, vars) => {
      qc.setQueryData<TimeAdmin[]>(["admin", "times-crud"], (old) =>
        old ? old.filter((t) => t.id !== vars.id) : old,
      );
      qc.invalidateQueries({ queryKey: ["admin", "times"], refetchType: "none" });
    },
  });
}

// ─── Feriados ───────────────────────────────────────────────────────────

export function useFeriados(filters: ListFeriadosQuery = {}) {
  return useQuery({
    queryKey: ["admin", "feriados", filters],
    queryFn: () =>
      apiClient.get<Feriado[]>("/api/feriados", { params: filters as Record<string, string> }),
  });
}

export function useCreateFeriado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateFeriado) => apiClient.post<Feriado>("/api/feriados", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "feriados"] }),
  });
}

export function useUpdateFeriado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data, payload }: { data: string; payload: UpdateFeriado }) =>
      apiClient.put<Feriado>(`/api/feriados/${data}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "feriados"] }),
  });
}

export function useDeleteFeriado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: string) => apiClient.delete<{ ok: true }>(`/api/feriados/${data}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "feriados"] }),
  });
}
