import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Lead {
  id: number;
  created_at: string;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
  faturamento: string | null;
  source: string | null;
  campaign: string | null;
  lead_number: number | null;
  nutshell_lead_id: number | null;
  status_id: number | null;
  sdr_id: number | null;
  sdr_name: string | null;
  closer_id: number | null;
  possui100k: boolean | null;
  step_submitted: number | null;
}

export function useLeadsList(startDate: string, endDate: string, statusId?: number, campaign?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["leads-list", startDate, endDate, statusId, campaign],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leads_list", {
        p_usuario_id: user?.analyticsId ?? 0,
        p_start_date: startDate,
        p_end_date: endDate,
        p_status_id: statusId || null,
        p_campaign: campaign || null,
      } as any);
      if (error) throw error;
      return (data as unknown as Lead[]) ?? [];
    },
    enabled: !!user?.analyticsId,
  });
}
