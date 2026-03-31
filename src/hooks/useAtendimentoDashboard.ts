import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

export interface AtendimentoData {
  leads_total: number;
  bant_total: number;
  ra_total: number;
  rr_total: number;
  noshow_total: number;
  won_total: number;
  bant_com_ra: number;
  bant_sem_ra: number;
  avg_lead_to_ra_days: number;
  avg_lead_to_won_days: number;
  avg_lead_to_bant_days: number;
}

export function useAtendimentoDashboard(dateRange: DateRange | undefined, sdrNutshellIds?: number[] | null) {
  const startDate = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : "";
  const endDate = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : "";

  return useQuery({
    queryKey: ["atendimento-data", startDate, endDate, sdrNutshellIds ?? null],
    queryFn: async (): Promise<AtendimentoData> => {
      const params: any = {
        start_date: startDate,
        end_date: endDate,
      };
      if (sdrNutshellIds && sdrNutshellIds.length > 0) {
        params.p_sdr_nutshell_ids = sdrNutshellIds;
      }
      const { data, error } = await supabase.rpc("get_atendimento_data" as any, params);
      if (error) throw error;
      const row = (data as any)?.[0] ?? data;
      return {
        leads_total: Number(row?.leads_total ?? 0),
        bant_total: Number(row?.bant_total ?? 0),
        ra_total: Number(row?.ra_total ?? 0),
        rr_total: Number(row?.rr_total ?? 0),
        noshow_total: Number(row?.noshow_total ?? 0),
        won_total: Number(row?.won_total ?? 0),
        bant_com_ra: Number(row?.bant_com_ra ?? 0),
        bant_sem_ra: Number(row?.bant_sem_ra ?? 0),
        avg_lead_to_ra_days: Number(row?.avg_lead_to_ra_hours ?? 0),
        avg_lead_to_won_days: Number(row?.avg_lead_to_won_days ?? 0),
        avg_lead_to_bant_days: Number(row?.avg_lead_to_bant_hours ?? 0),
      };
    },
    enabled: !!startDate && !!endDate,
  });
}
