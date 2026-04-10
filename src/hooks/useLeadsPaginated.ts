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
  campaign?: string;
  source?: string;
  sdrIds?: number[];
  timeIds?: number[];
  statusId?: number;
  sortField?: string;
  sortDir?: string;
  filters?: DynamicFilter[];
}

export function useLeadsPaginated({
  page, pageSize, search, campaign, source,
  sdrIds, timeIds, statusId,
  sortField = "created_at", sortDir = "desc",
  filters,
}: UseLeadsPaginatedParams) {
  const { user } = useAuth();

  const filtersPayload = filters?.length
    ? filters.map(({ code, operador, valor }) => ({ code, operador, valor }))
    : null;

  return useQuery({
    queryKey: ["leads-paginated", page, pageSize, search, campaign, source, sdrIds, timeIds, statusId, sortField, sortDir, filtersPayload],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_paginated", {
        p_usuario_id: user?.analyticsId ?? 0,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
        p_search: search || null,
        p_campaign: campaign || null,
        p_source: source || null,
        p_sdr_ids: sdrIds?.length ? sdrIds : null,
        p_time_ids: timeIds?.length ? timeIds : null,
        p_status_id: statusId || null,
        p_sort_field: sortField,
        p_sort_dir: sortDir,
        p_filters: filtersPayload,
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
