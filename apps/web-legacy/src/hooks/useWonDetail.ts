import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface WonDetail {
  id: number;
  lead_id: number;
  lead_number: number;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_id: number;
  closer_nome: string | null;
  sdr_id: number;
  sdr_nome: string | null;
  creator_id: number | null;
  creator_nome: string | null;
  data_won: string | null;
  created_at: string;
  status_id: number;
  status_nome: string | null;
  status_ordem: number | null;
  produto_id: number | null;
  produto_nome: string | null;
  valor: number | null;
  cashback: number | null;
  fechou_na_chamada: boolean;
}

export function useWonDetail(wonId: number | null) {
  return useQuery({
    queryKey: ["won-detail", wonId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_won_detail", {
        p_won_id: wonId,
      } as never);
      if (error) throw error;
      const rows = data as unknown as WonDetail[];
      if (!rows?.length) return null;
      return rows[0];
    },
    enabled: !!wonId,
  });
}

export function getWonTotalPagamentos(
  pagamentos: Array<{ valor: number; deletado?: boolean }> | null | undefined,
) {
  return (pagamentos ?? []).reduce(
    (sum, pagamento) => (pagamento.deletado ? sum : sum + (Number(pagamento.valor) || 0)),
    0,
  );
}

export function useUpdateWonField(wonId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ field, value }: { field: string; value: string }) => {
      const { error } = await supabase.rpc("update_won_field", {
        p_won_id: wonId,
        p_field: field,
        p_value: value,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["won-detail", wonId] });
    },
  });
}

export function useUpdateWonStatus(wonId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (statusId: number) => {
      const { error } = await supabase.rpc("update_won_status", {
        p_won_id: wonId,
        p_status_id: statusId,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["won-detail", wonId] });
      qc.invalidateQueries({ queryKey: ["wons-paginated"] });
      qc.invalidateQueries({ queryKey: ["wons-kanban"] });
    },
  });
}

export function useCancelWon(wonId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_won", {
        p_won_id: wonId,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wons-paginated"] });
      qc.invalidateQueries({ queryKey: ["wons-kanban"] });
    },
  });
}
