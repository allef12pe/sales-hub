import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface PaginatedWon {
  id: number;
  lead_id: number;
  lead_number: number;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_id: number;
  closer_nome: string | null;
  sdr_id: number;
  sdr_nome: string | null;
  creator_id: number | null;
  creator_nome: string | null;
  data_won: string | null;
  status_id: number;
  status_nome: string;
  produto_id: number | null;
  produto_nome: string | null;
  valor: number | null;
  cashback: number | null;
  created_at: string;
  total_count: number;
}

interface UseWonsPaginatedParams {
  page: number;
  pageSize: number;
  search?: string;
  statusId?: number;
  filters?: DynamicFilter[];
  segmentoId?: number;
}

export function useWonsPaginated({
  page, pageSize, search, statusId, filters, segmentoId,
}: UseWonsPaginatedParams) {
  const { user } = useAuth();

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useQuery({
    queryKey: ["wons-paginated", page, pageSize, search, statusId, filtersPayload, segmentoId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_wons_list" as any, {
        p_usuario_id: user?.analyticsId ?? 0,
        p_status_id: statusId ?? null,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
        p_search: search || null,
        p_filters: filtersPayload,
        p_segmento_id: segmentoId ?? null,
      });
      if (error) throw error;
      const rows = (data as unknown as PaginatedWon[]) ?? [];
      const total = rows.length > 0 ? rows[0].total_count : 0;
      return { data: rows, total };
    },
    enabled: !!user?.analyticsId,
    placeholderData: keepPreviousData,
  });
}
