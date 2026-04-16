import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface WonLeadPerfil {
  id: number;
  lead_id: number;
  personalidade: string | null;
  comunicacao: string | null;
  motivacao: string | null;
  gatilhos: string | null;
  duvidas: string | null;
  objecoes: string | null;
  pontos_conexao: string | null;
  concorrentes: string | null;
  expectativas: string | null;
  ja_importou: string | null;
  pesquisou_servicos: string | null;
  cargo_empresa: string | null;
  valor_investimento: string | null;
  ramo_atuacao: string | null;
  perfil_negocio: string | null;
  bant_budget: string | null;
  bant_authority: string | null;
  bant_need: string | null;
  bant_timing: string | null;
}

export function useWonLeadPerfil(wonId: number | null) {
  return useQuery({
    queryKey: ["won-lead-perfil", wonId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_won_lead_perfil" as any, {
        p_won_id: wonId,
      });
      if (error) throw error;
      const rows = (data as unknown as WonLeadPerfil[]) ?? [];
      return rows.length ? rows[0] : null;
    },
    enabled: !!wonId,
  });
}
