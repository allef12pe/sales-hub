import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface PaginatedReuniao {
  id: number;
  lead_id: number;
  closer_id: number;
  sdr_id: number | null;
  creator_id: number | null;
  data_inicial_agendada: string;
  data_final_agendada: string | null;
  data_realizada: string | null;
  status_id: number | null;
  status_label: string;
  tipo_id: number | null;
  tipo_nome: string;
  resultado: string | null;
  observacoes: string | null;
  link_reuniao: string | null;
  link_gravacao: string | null;
  link_transcricao: string | null;
  lead_number: number | null;
  duracao: number | null;
  bant: any;
  bant_status: string | null;
  created_at: string;
  updated_at: string;
  lead_nome: string | null;
  lead_email: string | null;
  lead_telefone: string | null;
  lead_empresa: string | null;
  lead_faturamento: string | null;
  closer_nome: string | null;
  sdr_nome: string | null;
  creator_nome: string | null;
  total_count: number;
}

interface UseReunioesPaginatedParams {
  page: number;
  pageSize: number;
  search?: string;
  statusId?: number;
  filters?: DynamicFilter[];
  segmentoId?: number;
}

export function useReunioesPaginated({
  page, pageSize, search, statusId, filters, segmentoId,
}: UseReunioesPaginatedParams) {
  const { user } = useAuth();

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useQuery({
    queryKey: ["reunioes-paginated", page, pageSize, search, statusId, filtersPayload, segmentoId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_reunioes_list" as any, {
        p_usuario_id: user?.analyticsId ?? 0,
        p_status_id: statusId ?? null,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
        p_search: search || null,
        p_filters: filtersPayload,
        p_segmento_id: segmentoId ?? null,
      });
      if (error) throw error;
      const rows = (data as unknown as PaginatedReuniao[]) ?? [];
      const total = rows.length > 0 ? rows[0].total_count : 0;
      return { data: rows, total };
    },
    enabled: !!user?.analyticsId,
    placeholderData: keepPreviousData,
  });
}
