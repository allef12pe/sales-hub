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
 *
 * `selectedValue` (opcional) garante que o valor atualmente persistido
 * apareça na lista mesmo se ele não passar pelos filtros padrão da RPC
 * (ex.: usuário com role diferente que ainda está atribuído a um registro).
 */
export function useLookupOptions(
  atributoId: number | null | undefined,
  enabled = true,
  selectedValue?: string | null,
) {
  const normalizedSelected = selectedValue && selectedValue !== "" ? selectedValue : null;
  return useQuery({
    queryKey: ["lookup-options", atributoId, normalizedSelected],
    queryFn: async () => {
      if (!atributoId) return [] as LookupOption[];
      const { data, error } = await supabase.rpc("get_lookup_options" as any, {
        p_atributo_id: atributoId,
        p_selected_value: normalizedSelected,
      } as any);
      if (error) throw error;
      return ((data as unknown) as LookupOption[]) ?? [];
    },
    enabled: !!atributoId && enabled,
    staleTime: 5 * 60 * 1000,
  });
}
