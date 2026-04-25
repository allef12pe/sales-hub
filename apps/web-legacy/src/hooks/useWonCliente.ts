import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface WonCliente {
  id: number;
  lead_id: number;
  nome_completo: string | null;
  cpf: string | null;
  cnpj: string | null;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
  empresa: string | null;
  cargo_empresa: string | null;
  projeto: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  tem_radar: boolean | null;
}

export function useWonCliente(wonId: number | null) {
  return useQuery({
    queryKey: ["won-cliente", wonId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_won_cliente" as any, {
        p_won_id: wonId,
      });
      if (error) throw error;
      const rows = (data as unknown as WonCliente[]) ?? [];
      return rows.length ? rows[0] : null;
    },
    enabled: !!wonId,
  });
}
