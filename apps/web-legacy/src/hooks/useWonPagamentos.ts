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
  validado_motivo: string | null;
  link_comprovante: string | null;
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
      return ((data ?? []) as Array<Record<string, unknown>>).map((item) => ({
        id: Number(item.id),
        won_id: Number(item.won_id),
        forma_pagamento: String(item.forma_pagamento ?? ""),
        valor: Number(item.valor ?? 0),
        parcelas: item.parcelas == null ? null : Number(item.parcelas),
        sinal: Boolean(item.sinal),
        link_gerado: item.link_gerado == null ? null : String(item.link_gerado),
        pago: Boolean(item.pago),
        validado: Boolean(item.validado),
        validado_motivo: item.validado_motivo == null ? null : String(item.validado_motivo),
        link_comprovante: item.link_comprovante == null ? null : String(item.link_comprovante),
        deletado: Boolean(item.deletado),
        created_at: String(item.created_at ?? ""),
      } satisfies WonPagamento));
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
