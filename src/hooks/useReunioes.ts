import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Reuniao {
  id: number;
  lead_id: number;
  closer_id: number;
  sdr_id: number | null;
  creator_id: number | null;
  data_inicial_agendada: string;
  data_final_agendada: string | null;
  data_realizada: string | null;
  status: string | null;
  resultado: string | null;
  observacoes: string | null;
  link_reuniao: string | null;
  link_gravacao: string | null;
  link_transcricao: string | null;
  lead_number: number | null;
  created_at: string;
  updated_at: string;
  lead_nome: string | null;
  lead_email: string | null;
  lead_telefone: string | null;
  lead_empresa: string | null;
  lead_faturamento: string | null;
  closer_nome: string | null;
  sdr_nome: string | null;
  creator_nome: string | null;
}

export function useReunioes(startDate: string, endDate: string, status?: string, closerId?: number) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["reunioes", startDate, endDate, status, closerId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_reunioes_list", {
        p_usuario_id: user?.analyticsId ?? 0,
        p_start_date: startDate,
        p_end_date: endDate,
        p_status: status || null,
        p_closer_id: closerId || null,
      } as any);
      if (error) throw error;
      return (data as unknown as Reuniao[]) ?? [];
    },
    enabled: !!user?.analyticsId,
  });
}
