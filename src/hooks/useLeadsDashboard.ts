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

function formatDate(d: Date) {
  return format(d, "yyyy-MM-dd");
}

export function useLeadsDashboard(dateRange: DateRange | undefined) {
  const startDate = dateRange?.from ? formatDate(dateRange.from) : "";
  const endDate = dateRange?.to ? formatDate(dateRange.to) : "";
  const enabled = !!startDate && !!endDate;

  const summary = useQuery({
    queryKey: ["leads-summary", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_summary", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsSummary[])?.[0] ?? { total: 0, descarte: 0, mql1: 0, mql2: 0, mql3: 0 };
    },
    enabled,
  });

  const byDate = useQuery({
    queryKey: ["leads-by-date", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_date", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsByDate[]) ?? [];
    },
    enabled,
  });

  const byHour = useQuery({
    queryKey: ["leads-by-hour", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_hour", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsByHour[]) ?? [];
    },
    enabled,
  });

  const byFaturamento = useQuery({
    queryKey: ["leads-by-faturamento", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_by_faturamento", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsByFaturamento[]) ?? [];
    },
    enabled,
  });

  const topCampaigns = useQuery({
    queryKey: ["leads-top-campaigns", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_top_campaigns", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as LeadsTopCampaign[]) ?? [];
    },
    enabled,
  });

  const topSources = useQuery({
    queryKey: ["leads-top-sources", startDate, endDate],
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

  const funnel = useQuery({
    queryKey: ["funnel-data", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_funnel_data", {
        start_date: startDate,
        end_date: endDate,
      });
      if (error) throw error;
      return (data as unknown as FunnelData[])?.[0] ?? { leads: 0, mql: 0, sql_count: 0, ra: 0, rr: 0, won: 0 };
    },
    enabled,
  });

  const distinctCampaigns = useQuery({
    queryKey: ["leads-distinct-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_distinct_campaigns" as any);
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
