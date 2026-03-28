import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CustosByDateRow {
  date: string;
  won_count: number;
  leads_count: number;
  noshow_count: number;
}

async function fetchCustosByDate(startDate: string, endDate: string): Promise<CustosByDateRow[]> {
  const { data, error } = await supabase.rpc("get_custos_by_date", {
    start_date: startDate,
    end_date: endDate,
  });

  if (error) throw error;

  return (data as any[]).map((row) => ({
    date: row.date,
    won_count: Number(row.won_count ?? 0),
    leads_count: Number(row.leads_count ?? 0),
    noshow_count: Number(row.noshow_count ?? 0),
  }));
}

export function useCustosByDate(startDate: string | undefined, endDate: string | undefined) {
  return useQuery({
    queryKey: ["custos-by-date", startDate, endDate],
    queryFn: () => fetchCustosByDate(startDate!, endDate!),
    enabled: !!startDate && !!endDate,
    staleTime: 5 * 60 * 1000,
  });
}
