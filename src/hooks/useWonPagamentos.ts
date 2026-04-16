import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface WonPagamento {
  id: number;
  won_id: number;
  forma_pagamento: string;
  valor: number;
  parcelas: number | null;
  sinal: boolean;
  link_gerado: string | null;
  pago: boolean;
  validado: boolean;
  comprovante_url: string | null;
  deletado: boolean;
  created_at: string;
}

export function useWonPagamentos(wonId: number | null) {
  return useQuery({
    queryKey: ["won-pagamentos", wonId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_won_pagamentos" as any, {
        p_won_id: wonId,
      });
      if (error) throw error;
      return (data as unknown as WonPagamento[]) ?? [];
    },
    enabled: !!wonId,
  });
}

export function useSoftDeletePagamento(wonId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pagamentoId: number) => {
      const { error } = await supabase.rpc("soft_delete_pagamento" as any, {
        p_pagamento_id: pagamentoId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["won-pagamentos", wonId] });
    },
  });
}
