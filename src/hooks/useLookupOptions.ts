import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LookupOption {
  valor: string;
  label: string;
}

/**
 * Hook genérico que busca opções dinamicamente para campos do tipo
 * `select_lookup`. A configuração (`lookup_config`) está no banco —
 * o hook só passa o id do atributo e a RPC resolve a fonte/filtro.
 */
export function useLookupOptions(atributoId: number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ["lookup-options", atributoId],
    queryFn: async () => {
      if (!atributoId) return [] as LookupOption[];
      const { data, error } = await supabase.rpc("get_lookup_options" as any, {
        p_atributo_id: atributoId,
      });
      if (error) throw error;
      return ((data as unknown) as LookupOption[]) ?? [];
    },
    enabled: !!atributoId && enabled,
    staleTime: 5 * 60 * 1000,
  });
}
