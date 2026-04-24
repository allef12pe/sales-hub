import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LostOutcome {
  id: number;
  nome: string;
  nutshell_id: number | null;
}

export function useLostOutcomes(enabled: boolean = true) {
  return useQuery({
    queryKey: ["lost-outcomes"],
    queryFn: async (): Promise<LostOutcome[]> => {
      const { data, error } = await supabase.rpc("get_lost_outcomes" as any);
      if (error) throw error;
      return ((data as any[]) || []).map((o) => ({
        id: Number(o.id),
        nome: o.nome,
        nutshell_id: o.nutshell_id != null ? Number(o.nutshell_id) : null,
      }));
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
