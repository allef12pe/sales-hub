import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, startOfMonth } from "date-fns";
import { DateRange } from "react-day-picker";

export interface SdrMetrics {
  nutshell_id: number;
  nome: string;
  cargo: string;
  photo_url: string;
  data_admissao: string;
  rr_count: number;
  ra_count: number;
  noshow_count: number;
  won_count: number;
  leads_total: number;
  bant_total: number;
  avg_tempo_agendamento: number;
  avg_tempo_contato: number;
  avg_tempo_fechamento: number;
}

function formatDate(d: Date) {
  return format(d, "yyyy-MM-dd");
}

async function fetchMetrics(userId: number, startDate: string, endDate: string): Promise<SdrMetrics | null> {
  const { data, error } = await supabase.rpc("get_sdr_individual_metrics", {
    p_user_id: userId,
    start_date: startDate,
    end_date: endDate,
  } as any);

  if (error) throw error;
  const rows = data as any[];
  if (!rows || rows.length === 0) return null;
  return rows[0] as SdrMetrics;
}

export function useSdrIndividual(userId: string) {
  const numericId = parseInt(userId, 10);

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  // Current month metrics
  const monthStart = formatDate(startOfMonth(new Date()));
  const today = formatDate(new Date());

  const monthQuery = useQuery({
    queryKey: ["sdr-individual-month", numericId, monthStart, today],
    queryFn: () => fetchMetrics(numericId, monthStart, today),
    enabled: !isNaN(numericId),
  });

  // Period metrics
  const periodStart = dateRange?.from ? formatDate(dateRange.from) : monthStart;
  const periodEnd = dateRange?.to ? formatDate(dateRange.to) : today;

  const periodQuery = useQuery({
    queryKey: ["sdr-individual-period", numericId, periodStart, periodEnd],
    queryFn: () => fetchMetrics(numericId, periodStart, periodEnd),
    enabled: !isNaN(numericId),
  });

  return {
    monthData: monthQuery.data,
    monthLoading: monthQuery.isLoading,
    periodData: periodQuery.data,
    periodLoading: periodQuery.isLoading,
    dateRange,
    setDateRange,
  };
}
