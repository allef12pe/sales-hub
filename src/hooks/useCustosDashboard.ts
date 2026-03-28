import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CustosData {
  faturamento_total: number;
  faturamento_liquido: number;
  faturamento_black: number;
  faturamento_xp: number;
  won_count: number;
  won_count_black: number;
  won_count_xp: number;
  meta_global: number;
  leads_total: number;
  mql1_count: number;
  mql2_count: number;
  mql3_count: number;
  descarte_count: number;
  ra_total: number;
  rr_total: number;
  noshow_total: number;
  ticket_fat_total: number;
  ticket_fat_black: number;
  ticket_fat_xp: number;
  ticket_count_total: number;
  ticket_count_black: number;
  ticket_count_xp: number;
}

async function fetchCustosData(startDate: string, endDate: string): Promise<CustosData> {
  const { data, error } = await supabase.rpc("get_custos_data", {
    start_date: startDate,
    end_date: endDate,
  });

  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  return {
    faturamento_total: Number(row?.faturamento_total ?? 0),
    faturamento_liquido: Number(row?.faturamento_liquido ?? 0),
    faturamento_black: Number(row?.faturamento_black ?? 0),
    faturamento_xp: Number(row?.faturamento_xp ?? 0),
    won_count: Number(row?.won_count ?? 0),
    won_count_black: Number(row?.won_count_black ?? 0),
    won_count_xp: Number(row?.won_count_xp ?? 0),
    meta_global: Number(row?.meta_global ?? 0),
    leads_total: Number(row?.leads_total ?? 0),
    mql1_count: Number(row?.mql1_count ?? 0),
    mql2_count: Number(row?.mql2_count ?? 0),
    mql3_count: Number(row?.mql3_count ?? 0),
    descarte_count: Number(row?.descarte_count ?? 0),
    ra_total: Number(row?.ra_total ?? 0),
    rr_total: Number(row?.rr_total ?? 0),
    noshow_total: Number(row?.noshow_total ?? 0),
    ticket_fat_total: Number(row?.ticket_fat_total ?? 0),
    ticket_fat_black: Number(row?.ticket_fat_black ?? 0),
    ticket_fat_xp: Number(row?.ticket_fat_xp ?? 0),
    ticket_count_total: Number(row?.ticket_count_total ?? 0),
    ticket_count_black: Number(row?.ticket_count_black ?? 0),
    ticket_count_xp: Number(row?.ticket_count_xp ?? 0),
  };
}

export function useCustosDashboard(startDate: string | undefined, endDate: string | undefined) {
  return useQuery({
    queryKey: ["custos-dashboard", startDate, endDate],
    queryFn: () => fetchCustosData(startDate!, endDate!),
    enabled: !!startDate && !!endDate,
    staleTime: 5 * 60 * 1000,
  });
}
