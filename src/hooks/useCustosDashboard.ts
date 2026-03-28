import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CustosData {
  faturamento_total: number;
  faturamento_black: number;
  faturamento_xp: number;
  won_count: number;
  won_count_black: number;
  won_count_xp: number;
  meta_global: number;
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
    faturamento_black: Number(row?.faturamento_black ?? 0),
    faturamento_xp: Number(row?.faturamento_xp ?? 0),
    won_count: Number(row?.won_count ?? 0),
    won_count_black: Number(row?.won_count_black ?? 0),
    won_count_xp: Number(row?.won_count_xp ?? 0),
    meta_global: Number(row?.meta_global ?? 0),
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
