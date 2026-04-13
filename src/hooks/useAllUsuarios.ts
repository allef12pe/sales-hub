import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface UsuarioSimple {
  id: number;
  nome: string;
  email: string;
}

export function useAllUsuarios() {
  return useQuery({
    queryKey: ["all-usuarios-simple"],
    queryFn: async (): Promise<UsuarioSimple[]> => {
      const { data, error } = await supabase.rpc("get_all_usuarios");
      if (error) throw error;
      return ((data as any[]) || [])
        .filter((u) => u.ativo)
        .map((u) => ({ id: u.id, nome: u.nome, email: u.email ?? "" }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
