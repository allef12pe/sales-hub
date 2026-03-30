import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Usuario {
  id: number;
  nome: string;
  nutshellId: number;
  photoUrl: string | null;
}

export function useUsuarios(funcao: "SDR" | "CLOSER") {
  return useQuery({
    queryKey: ["usuarios", funcao],
    queryFn: async (): Promise<Usuario[]> => {
      const { data, error } = await supabase.rpc("get_usuarios_by_funcao", {
        p_funcao: funcao,
      } as any);

      if (error) throw error;

      return ((data as any[]) || []).map((u) => ({
        id: u.id,
        nome: u.nome,
        nutshellId: u.nutshell_id,
        photoUrl: u.photo_url,
      }));
    },
  });
}
