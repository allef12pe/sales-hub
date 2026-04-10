import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";

export interface PaginatedLead {
  id: number;
  created_at: string;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
  faturamento: string | null;
  source: string | null;
  source_name: string | null;
  campaign: string | null;
  lead_number: number | null;
  nutshell_lead_id: number | null;
  status_id: number | null;
  status_name: string | null;
  sdr_id: number | null;
  sdr_name: string | null;
  closer_id: number | null;
  possui100k: boolean | null;
  step_submitted: number | null;
  total_count: number;
}

interface UseLeadsPaginatedParams {
  page: number;
  pageSize: number;
  search?: string;
  sortField?: string;
  sortDir?: string;
  filters?: DynamicFilter[];
  segmentoId?: number;
}

export function useLeadsPaginated({
  page, pageSize, search,
  sortField = "created_at", sortDir = "desc",
  filters, segmentoId,
}: UseLeadsPaginatedParams) {
  const { user } = useAuth();

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useQuery({
    queryKey: ["leads-paginated", page, pageSize, search, sortField, sortDir, filtersPayload, segmentoId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_paginated", {
        p_usuario_id: user?.analyticsId ?? 0,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
        p_search: search || null,
        p_sort_field: sortField,
        p_sort_dir: sortDir,
        p_filters: filtersPayload,
        p_segmento_id: segmentoId ?? null,
      } as any);
      if (error) throw error;
      const rows = (data as unknown as PaginatedLead[]) ?? [];
      const total = rows.length > 0 ? rows[0].total_count : 0;
      return { data: rows, total };
    },
    enabled: !!user?.analyticsId,
    placeholderData: keepPreviousData,
  });
}
