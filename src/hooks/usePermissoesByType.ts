import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PermissaoRecord {
  id: number;
  usuario_id: number;
  segmento_id: number | null;
  time_id: number | null;
  role_id: number | null;
  escopo: string;
  relacao_tipo: string;
}

export function usePermissoesByType(permissao: string, enabled = true) {
  return useQuery({
    queryKey: ["permissoes-by-type", permissao],
    queryFn: async (): Promise<PermissaoRecord[]> => {
      const { data, error } = await supabase.rpc("get_permissoes_by_type" as any, {
        p_permissao: permissao,
      });
      if (error) {
        console.error("get_permissoes_by_type error:", error);
        return [];
      }
      return (data as any[]) ?? [];
    },
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}
