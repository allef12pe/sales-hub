import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface KanbanWon {
  id: number;
  lead_id: number;
  lead_number: number;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_id: number;
  closer_nome: string | null;
  sdr_id: number;
  sdr_nome: string | null;
  data_won: string | null;
  status_id: number;
  status_nome: string;
  produto_nome: string | null;
  valor: number | null;
  total_count: number;
}

interface Params {
  statusId: number | null;
  search?: string;
  filters?: DynamicFilter[];
  segmentoId?: number;
  enabled?: boolean;
}

export function useWonsKanbanColumn({ statusId, search, filters, segmentoId, enabled = true }: Params) {
  const { user } = useAuth();
  const PAGE_SIZE = 10;

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useInfiniteQuery({
    queryKey: ["wons-kanban", statusId, search, filtersPayload, segmentoId],
    queryFn: async ({ pageParam = 0 }) => {
      const { data, error } = await supabase.rpc("get_wons_kanban" as any, {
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
      const rows = (data as unknown as KanbanWon[]) ?? [];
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
