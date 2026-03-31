import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface LeadsSummary {
  total: number;
  descarte: number;
  mql1: number;
  mql2: number;
  mql3: number;
}

export interface LeadsByDate {
  date: string;
  total: number;
  mql1: number;
  mql2: number;
  mql3: number;
  descarte: number;
}

export interface LeadsByHour {
  hour: number;
  count: number;
}

export interface LeadsByFaturamento {
  faturamento: string;
  count: number;
}

export interface LeadsCampaignClassified {
  campaign: string;
  mql1: number;
  mql2: number;
  mql3: number;
  desqualificado: number;
  total: number;
}

export interface LeadsFaturamentoByDate {
  date: string;
  nao_tem: number;
  menos_30k: number;
  f_30_50k: number;
  f_50_100k: number;
  f_100_250k: number;
  f_250_500k: number;
  f_500k_1m: number;
  f_1_5m: number;
  f_5_25m: number;
  f_25_50m: number;
  f_50m_mais: number;
  sem_info: number;
}

export interface LeadsTopCampaign {
  campaign: string;
  count: number;
}

export interface LeadsTopSource {
  source: string;
  count: number;
}

export interface LeadsDistinctSource {
  source_id: string;
  source_name: string;
}

export interface FunnelData {
  leads: number;
  mql: number;
  sql_count: number;
  ra: number;
  rr: number;
  won: number;
}

interface DateRange {
  from: Date;
  to: Date;
}

interface LeadsDashboardOptions {
  dateRange: DateRange | undefined;
  campaign?: string;
  source?: string;
}

function formatDate(d: Date) {
  return format(d, "yyyy-MM-dd");
}

export function useLeadsDashboard(dateRange: DateRange | undefined, campaign?: string, source?: string) {
  const startDate = dateRange?.from ? formatDate(dateRange.from) : "";
  const endDate = dateRange?.to ? formatDate(dateRange.to) : "";
  const enabled = !!startDate && !!endDate;

  const rpcParams = (base: Record<string, string>) => {
    const params: Record<string, string> = { ...base };
    if (campaign) params.p_campaign = campaign;
    if (source) params.p_source = source;
    return params;
  };

  const summary = useQuery({
    queryKey: ["leads-summary", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_summary" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsSummary[])?.[0] ?? { total: 0, descarte: 0, mql1: 0, mql2: 0, mql3: 0 };
    },
    enabled,
  });

  const byDate = useQuery({
    queryKey: ["leads-by-date", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_date" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsByDate[]) ?? [];
    },
    enabled,
  });

  const byHour = useQuery({
    queryKey: ["leads-by-hour", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_hour" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsByHour[]) ?? [];
    },
    enabled,
  });

  const byFaturamento = useQuery({
    queryKey: ["leads-by-faturamento", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_faturamento" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsByFaturamento[]) ?? [];
    },
    enabled,
  });

  const topCampaigns = useQuery({
    queryKey: ["leads-top-campaigns", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_top_campaigns" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsTopCampaign[]) ?? [];
    },
    enabled,
  });

  const topSources = useQuery({
    queryKey: ["leads-top-sources", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_top_sources" as any, {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsTopSource[]) ?? [];
    },
    enabled,
  });

  const campaignClassified = useQuery({
    queryKey: ["leads-campaign-classified", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_campaign_classified" as any, {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsCampaignClassified[]) ?? [];
    },
    enabled,
  });

  const faturamentoByDate = useQuery({
    queryKey: ["leads-faturamento-by-date", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_faturamento_by_date" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as LeadsFaturamentoByDate[]) ?? [];
    },
    enabled,
  });

  const funnel = useQuery({
    queryKey: ["funnel-data", startDate, endDate, campaign, source],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_funnel_data" as any, rpcParams({
        start_date: startDate,
        end_date: endDate,
      }));
      if (error) throw error;
      return (data as unknown as FunnelData[])?.[0] ?? { leads: 0, mql: 0, sql_count: 0, ra: 0, rr: 0, won: 0 };
    },
    enabled,
  });

  const distinctCampaigns = useQuery({
    queryKey: ["leads-distinct-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_distinct_campaigns");
      if (error) throw error;
      return ((data as unknown as { campaign: string }[]) ?? []).map((d) => d.campaign);
    },
    staleTime: 1000 * 60 * 10,
  });

  const distinctSources = useQuery({
    queryKey: ["leads-distinct-sources"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_distinct_sources" as any);
      if (error) throw error;
      return (data as unknown as LeadsDistinctSource[]) ?? [];
    },
    staleTime: 1000 * 60 * 10,
  });

  return {
    summary: summary.data,
    byDate: byDate.data,
    byHour: byHour.data,
    byFaturamento: byFaturamento.data,
    topCampaigns: topCampaigns.data,
    topSources: topSources.data,
    campaignClassified: campaignClassified.data,
    faturamentoByDate: faturamentoByDate.data,
    funnel: funnel.data,
    distinctCampaigns: distinctCampaigns.data,
    distinctSources: distinctSources.data,
    isLoading:
      summary.isLoading ||
      byDate.isLoading ||
      byHour.isLoading ||
      byFaturamento.isLoading ||
      topCampaigns.isLoading ||
      funnel.isLoading,
  };
}
