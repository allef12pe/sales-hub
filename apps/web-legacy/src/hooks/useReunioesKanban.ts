import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface KanbanReuniao {
  id: number;
  lead_id: number;
  closer_id: number;
  sdr_id: number | null;
  data_inicial_agendada: string;
  data_realizada: string | null;
  status_id: number | null;
  status_label: string;
  tipo_id: number | null;
  tipo_nome: string;
  lead_number: number | null;
  duracao: number | null;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_nome: string | null;
  sdr_nome: string | null;
  total_count: number;
}

interface Params {
  statusId: number | null;
  search?: string;
  filters?: DynamicFilter[];
  segmentoId?: number;
  enabled?: boolean;
}

export function useReunioesKanbanColumn({ statusId, search, filters, segmentoId, enabled = true }: Params) {
  const { user } = useAuth();
  const PAGE_SIZE = 10;

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useInfiniteQuery({
    queryKey: ["reunioes-kanban", statusId, search, filtersPayload, segmentoId],
    queryFn: async ({ pageParam = 0 }) => {
      const { data, error } = await supabase.rpc("get_reunioes_kanban" as any, {
        p_usuario_id: user?.analyticsId ?? 0,
        p_status_id: statusId,
        p_is_null_status: statusId === null,
        p_limit: PAGE_SIZE,
        p_offset: pageParam,
        p_search: search || null,
        p_filters: filtersPayload,
        p_segmento_id: segmentoId ?? null,
      });
      if (error) throw error;
      const rows = (data as unknown as KanbanReuniao[]) ?? [];
      const total = rows.length > 0 ? rows[0].total_count : 0;
      return { rows, total, offset: pageParam };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const next = lastPage.offset + PAGE_SIZE;
      return next >= lastPage.total ? undefined : next;
    },
    enabled: enabled && !!user?.analyticsId,
  });
}
