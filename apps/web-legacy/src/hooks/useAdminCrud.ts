import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Lead statuses
export interface LeadStatus { id: number; status: string; ordem: number; }

export function useLeadStatuses() {
  return useQuery({
    queryKey: ["lead-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_statuses" as any);
      if (error) throw error;
      return (data as unknown as LeadStatus[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Won statuses
export interface WonStatus { id: number; label: string; ordem: number; }

export function useWonStatuses() {
  return useQuery({
    queryKey: ["won-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_wons_statuses" as any);
      if (error) throw error;
      return (data as unknown as WonStatus[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Produtos
export interface Produto { id: number; nome: string; valor_base: number | null; }

export function useProdutos() {
  return useQuery({
    queryKey: ["produtos-ativos"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_produtos_ativos" as any);
      if (error) throw error;
      return (data as unknown as Produto[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Reuniao statuses
export interface ReuniaoStatus { id: number; label: string; ordem: number; }

export function useReuniaoStatuses() {
  return useQuery({
    queryKey: ["reuniao-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_reuniao_statuses" as any);
      if (error) throw error;
      return (data as unknown as ReuniaoStatus[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Entidade atributos
export interface EntidadeAtributo {
  id: number;
  code: string;
  label: string;
  dado_tipo: string;
  operadores: string[];
  opcoes?: { valor: string; label: string }[] | null;
}

export function useEntidadeAtributos(entidadeTipo: string) {
  return useQuery({
    queryKey: ["entidade-atributos", entidadeTipo],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_entidade_atributos" as any, { p_entidade_tipo: entidadeTipo });
      if (error) throw error;
      return (data as unknown as EntidadeAtributo[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

// Segmento detalhes
export interface SegmentoCondicao { id?: number; atributo_id: number; operador: string; valor: string; }
export interface SegmentoGrupo { id?: number; ordem: number; condicoes: SegmentoCondicao[]; }
export interface SegmentoDetalhes { id: number; nome: string; descricao: string; entidade_tipo: string; ativo: boolean; grupos: SegmentoGrupo[]; }

export function useSegmentoDetalhes(id: number | null) {
  return useQuery({
    queryKey: ["segmento-detalhes", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase.rpc("get_segmento_detalhes" as any, { p_id: id });
      if (error) throw error;
      return data as unknown as SegmentoDetalhes | null;
    },
    enabled: !!id,
    staleTime: 0,
  });
}

// Operator label map
export const OPERATOR_LABELS: Record<string, string> = {
  "=": "Igual a", "!=": "Diferente de", ">": "Maior que", ">=": "Maior ou igual",
  "<": "Menor que", "<=": "Menor ou igual", "ilike": "Contém", "in": "Está em",
  "not in": "Não está em", "between": "Entre", "is null": "É vazio", "is not null": "Não é vazio",
};

// Mutation helpers
export function useAdminMutations() {
  const qc = useQueryClient();

  const upsertLeadStatus = async (p: { p_id?: number; p_status: string; p_ordem: number }) => {
    const { error } = await supabase.rpc("upsert_lead_status" as any, { p_id: p.p_id ?? null, p_status: p.p_status, p_ordem: p.p_ordem });
    if (error) { toast.error("Erro ao salvar status"); throw error; }
    qc.invalidateQueries({ queryKey: ["lead-statuses"] });
  };

  const deleteLeadStatus = async (id: number) => {
    const { error } = await supabase.rpc("delete_lead_status" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir status"); throw error; }
    qc.invalidateQueries({ queryKey: ["lead-statuses"] });
  };

  const reorderLeadStatuses = async (ids: number[]) => {
    const { error } = await supabase.rpc("reorder_lead_statuses" as any, { p_ids: ids });
    if (error) { toast.error("Erro ao reordenar"); throw error; }
    qc.invalidateQueries({ queryKey: ["lead-statuses"] });
  };

  const upsertReuniaoStatus = async (p: { p_id?: number; p_label: string; p_ordem: number }) => {
    const { error } = await supabase.rpc("upsert_reuniao_status" as any, { p_id: p.p_id ?? null, p_label: p.p_label, p_ordem: p.p_ordem });
    if (error) { toast.error("Erro ao salvar status"); throw error; }
    qc.invalidateQueries({ queryKey: ["reuniao-statuses"] });
  };

  const deleteReuniaoStatus = async (id: number) => {
    const { error } = await supabase.rpc("delete_reuniao_status" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir status"); throw error; }
    qc.invalidateQueries({ queryKey: ["reuniao-statuses"] });
  };

  const reorderReuniaoStatuses = async (ids: number[]) => {
    const { error } = await supabase.rpc("reorder_reuniao_statuses" as any, { p_ids: ids });
    if (error) { toast.error("Erro ao reordenar"); throw error; }
    qc.invalidateQueries({ queryKey: ["reuniao-statuses"] });
  };

  // Won status mutations
  const upsertWonStatus = async (p: { p_id?: number; p_nome: string; p_ordem: number }) => {
    const { error } = await supabase.rpc("upsert_wons_status" as any, { p_id: p.p_id ?? null, p_nome: p.p_nome, p_ordem: p.p_ordem });
    if (error) { toast.error("Erro ao salvar status"); throw error; }
    qc.invalidateQueries({ queryKey: ["won-statuses"] });
  };

  const deleteWonStatus = async (id: number) => {
    const { error } = await supabase.rpc("delete_wons_status" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir status"); throw error; }
    qc.invalidateQueries({ queryKey: ["won-statuses"] });
  };

  const reorderWonStatuses = async (ids: number[]) => {
    const { error } = await supabase.rpc("reorder_wons_statuses" as any, { p_ids: ids });
    if (error) { toast.error("Erro ao reordenar"); throw error; }
    qc.invalidateQueries({ queryKey: ["won-statuses"] });
  };

  const upsertSegmento = async (p: { p_id?: number; p_nome: string; p_descricao: string; p_entidade_tipo: string; p_ativo: boolean }) => {
    const { error } = await supabase.rpc("upsert_segmento" as any, { p_id: p.p_id ?? null, p_nome: p.p_nome, p_descricao: p.p_descricao, p_entidade_tipo: p.p_entidade_tipo, p_ativo: p.p_ativo });
    if (error) { toast.error("Erro ao salvar segmento"); throw error; }
    qc.invalidateQueries({ queryKey: ["segmentos"] });
  };

  const deleteSegmento = async (id: number) => {
    const { error } = await supabase.rpc("delete_segmento" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir segmento"); throw error; }
    qc.invalidateQueries({ queryKey: ["segmentos"] });
  };

  const upsertSegmentoCompleto = async (p: {
    p_id?: number; p_nome: string; p_descricao: string;
    p_entidade_tipo: string; p_ativo: boolean;
    p_grupos: { ordem: number; condicoes: { atributo_id: number; operador: string; valor: string }[] }[];
  }) => {
    const { data, error } = await supabase.rpc("upsert_segmento_completo" as any, {
      p_id: p.p_id ?? null, p_nome: p.p_nome, p_descricao: p.p_descricao,
      p_entidade_tipo: p.p_entidade_tipo, p_ativo: p.p_ativo, p_grupos: p.p_grupos,
    });
    if (error) { toast.error("Erro ao salvar segmento"); throw error; }
    qc.invalidateQueries({ queryKey: ["segmentos"] });
    qc.invalidateQueries({ queryKey: ["segmento-detalhes"] });
    return data as unknown as number;
  };

  const upsertTime = async (p: { p_id?: number; p_nome: string; p_nutshell_id?: number | null }) => {
    const { data, error } = await supabase.rpc("upsert_time" as any, { p_id: p.p_id ?? null, p_nome: p.p_nome, p_nutshell_id: p.p_nutshell_id ?? null });
    if (error) { toast.error("Erro ao salvar time"); throw error; }
    qc.invalidateQueries({ queryKey: ["times"] });
    return data as unknown as number;
  };

  const deleteTime = async (id: number) => {
    const { error } = await supabase.rpc("delete_time" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir time"); throw error; }
    qc.invalidateQueries({ queryKey: ["times"] });
    qc.invalidateQueries({ queryKey: ["time-membros"] });
  };

  const setTimeMembros = async (timeId: number, userIds: number[]) => {
    const { error } = await supabase.rpc("set_time_membros" as any, { p_time_id: timeId, p_usuario_ids: userIds });
    if (error) { toast.error("Erro ao atualizar membros"); throw error; }
    qc.invalidateQueries({ queryKey: ["time-membros"] });
  };

  const upsertUsuario = async (p: { p_id?: number; p_nome: string; p_email: string; p_role_id?: number | null; p_ativo: boolean }) => {
    const { error } = await supabase.rpc("upsert_usuario" as any, { p_id: p.p_id ?? null, p_nome: p.p_nome, p_email: p.p_email, p_role_id: p.p_role_id ?? null, p_ativo: p.p_ativo });
    if (error) { toast.error("Erro ao salvar usuário"); throw error; }
    qc.invalidateQueries({ queryKey: ["all-usuarios"] });
  };

  const deleteUsuario = async (id: number) => {
    const { error } = await supabase.rpc("delete_usuario" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir usuário"); throw error; }
    qc.invalidateQueries({ queryKey: ["all-usuarios"] });
  };

  const upsertRole = async (p: { p_id?: number; p_nome: string }) => {
    const { data, error } = await supabase.rpc("upsert_role" as any, { p_id: p.p_id ?? null, p_nome: p.p_nome });
    if (error) { toast.error("Erro ao salvar função"); throw error; }
    qc.invalidateQueries({ queryKey: ["roles-list"] });
    return data as unknown as number;
  };

  const deleteRole = async (id: number) => {
    const { error } = await supabase.rpc("delete_role" as any, { p_id: id });
    if (error) { toast.error("Erro ao excluir função"); throw error; }
    qc.invalidateQueries({ queryKey: ["roles-list"] });
    qc.invalidateQueries({ queryKey: ["all-usuarios"] });
  };

  return {
    upsertLeadStatus, deleteLeadStatus, reorderLeadStatuses,
    upsertReuniaoStatus, deleteReuniaoStatus, reorderReuniaoStatuses,
    upsertWonStatus, deleteWonStatus, reorderWonStatuses,
    upsertSegmento, deleteSegmento, upsertSegmentoCompleto,
    upsertTime, deleteTime, setTimeMembros,
    upsertUsuario, deleteUsuario,
    upsertRole, deleteRole,
  };
}
