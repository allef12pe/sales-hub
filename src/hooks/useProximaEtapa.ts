import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Hook genérico para resolver a próxima etapa de qualquer entidade
 * (won, lead, reuniao) a partir do status atual. Lê a coluna
 * `proxima_etapa` da tabela de status correspondente.
 */
export function useProximaEtapa(
  entidadeTipo: "won" | "lead" | "reuniao",
  statusId: number | null | undefined,
) {
  return useQuery({
    queryKey: ["proxima-etapa", entidadeTipo, statusId],
    queryFn: async () => {
      if (!statusId) return null;
      const { data, error } = await supabase.rpc("get_proxima_etapa" as any, {
        p_entidade_tipo: entidadeTipo,
        p_status_id: statusId,
      });
      if (error) throw error;
      return (data as number | null) ?? null;
    },
    enabled: !!statusId,
    staleTime: 5 * 60 * 1000,
  });
}
