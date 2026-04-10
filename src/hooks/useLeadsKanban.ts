import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface KanbanLead {
  id: number;
  created_at: string;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
  faturamento: string | null;
  source: string | null;
  campaign: string | null;
  lead_number: number | null;
  nutshell_lead_id: number | null;
  status_id: number | null;
  sdr_id: number | null;
  sdr_name: string | null;
  possui100k: boolean | null;
  step_submitted: number | null;
  total_count: number;
}

interface UseLeadsKanbanColumnParams {
  statusId: number | null;
  search?: string;
  campaign?: string;
  source?: string;
  sdrIds?: number[];
  timeIds?: number[];
  filters?: DynamicFilter[];
  enabled?: boolean;
}

export function useLeadsKanbanColumn({
  statusId, search, campaign, source, sdrIds, timeIds, filters, enabled = true,
}: UseLeadsKanbanColumnParams) {
  const { user } = useAuth();
  const PAGE_SIZE = 10;

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useInfiniteQuery({
    queryKey: ["leads-kanban", statusId, search, campaign, source, sdrIds, timeIds, filtersPayload],
    queryFn: async ({ pageParam = 0 }) => {
      const { data, error } = await supabase.rpc("get_leads_kanban", {
        p_usuario_id: user?.analyticsId ?? 0,
        p_status_id: statusId,
        p_is_null_status: statusId === null,
        p_limit: PAGE_SIZE,
        p_offset: pageParam,
        p_search: search || null,
        p_campaign: campaign || null,
        p_source: source || null,
        p_sdr_ids: sdrIds?.length ? sdrIds : null,
        p_time_ids: timeIds?.length ? timeIds : null,
        p_filters: filtersPayload,
      } as any);
      if (error) throw error;
      const rows = (data as unknown as KanbanLead[]) ?? [];
      const total = rows.length > 0 ? rows[0].total_count : 0;
      return { rows, total, offset: pageParam };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + PAGE_SIZE;
      if (nextOffset >= lastPage.total) return undefined;
      return nextOffset;
    },
    enabled: enabled && !!user?.analyticsId,
  });
}
