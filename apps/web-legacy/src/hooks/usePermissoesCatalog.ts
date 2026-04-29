import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CatalogPermission {
  permissao: string;
  descricao: string | null;
  grupo: string;
}

export interface CatalogGroup {
  grupo: string;
  items: CatalogPermission[];
}

/**
 * Catálogo de permissões orientado ao banco.
 * Substitui qualquer lista hardcoded em UI — sempre consulta `analytics.permissoes`
 * via RPC `get_permissoes_catalog`.
 */
export function usePermissoesCatalog() {
  const query = useQuery({
    queryKey: ["permissoes-catalog"],
    queryFn: async (): Promise<CatalogPermission[]> => {
      const { data, error } = await supabase.rpc("get_permissoes_catalog" as any);
      if (error) {
        console.error("get_permissoes_catalog error:", error);
        return [];
      }
      return ((data as unknown) as CatalogPermission[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const groups: CatalogGroup[] = [];
  const map = new Map<string, CatalogPermission[]>();
  (query.data ?? []).forEach((p) => {
    const arr = map.get(p.grupo) ?? [];
    arr.push(p);
    map.set(p.grupo, arr);
  });
  for (const [grupo, items] of map.entries()) {
    groups.push({ grupo, items });
  }

  return { ...query, groups };
}
