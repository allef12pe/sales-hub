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

export interface AtendimentoReunioesBySdr {
  date: string;
  sdr_id: number;
  sdr_nome: string;
  ra_count: number;
  rr_count: number;
  won_count: number;
}

export interface AtendimentoContatoBySdr {
  date: string;
  sdr_id: number;
  sdr_nome: string;
  leads_total: number;
  contato: number;
  sem_contato: number;
  avg_tempo_horas: number;
}

export function useAtendimentoDashboard(dateRange: DateRange | undefined, sdrNutshellIds?: number[] | null) {
  const startDate = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : "";
  const endDate = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : "";

  const mainQuery = useQuery({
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

  const reunioesQuery = useQuery({
    queryKey: ["atendimento-reunioes-sdr", startDate, endDate, sdrNutshellIds ?? null],
    queryFn: async (): Promise<AtendimentoReunioesBySdr[]> => {
      const params: any = { start_date: startDate, end_date: endDate };
      if (sdrNutshellIds && sdrNutshellIds.length > 0) {
        params.p_sdr_nutshell_ids = sdrNutshellIds;
      }
      const { data, error } = await supabase.rpc("get_atendimento_reunioes_by_sdr" as any, params);
      if (error) throw error;
      return ((data as any[]) ?? []).map((r: any) => ({
        date: String(r.date),
        sdr_id: Number(r.sdr_id),
        sdr_nome: String(r.sdr_nome),
        ra_count: Number(r.ra_count),
        rr_count: Number(r.rr_count),
        won_count: Number(r.won_count),
      }));
    },
    enabled: !!startDate && !!endDate,
  });

  const contatoQuery = useQuery({
    queryKey: ["atendimento-contato-sdr", startDate, endDate, sdrNutshellIds ?? null],
    queryFn: async (): Promise<AtendimentoContatoBySdr[]> => {
      const params: any = { start_date: startDate, end_date: endDate };
      if (sdrNutshellIds && sdrNutshellIds.length > 0) {
        params.p_sdr_nutshell_ids = sdrNutshellIds;
      }
      const { data, error } = await supabase.rpc("get_atendimento_contato_by_sdr" as any, params);
      if (error) throw error;
      return ((data as any[]) ?? []).map((r: any) => ({
        date: String(r.date),
        sdr_id: Number(r.sdr_id),
        sdr_nome: String(r.sdr_nome),
        leads_total: Number(r.leads_total),
        contato: Number(r.contato),
        sem_contato: Number(r.sem_contato),
        avg_tempo_horas: Number(r.avg_tempo_horas),
      }));
    },
    enabled: !!startDate && !!endDate,
  });

  return {
    data: mainQuery.data,
    isLoading: mainQuery.isLoading,
    reunioesBySdr: reunioesQuery.data,
    contatoBySdr: contatoQuery.data,
    isLoadingAnalytics: reunioesQuery.isLoading || contatoQuery.isLoading,
  };
}
