import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TimeSimple {
  id: number;
  nome: string;
}

export function useTimes() {
  return useQuery({
    queryKey: ["times-simple"],
    queryFn: async (): Promise<TimeSimple[]> => {
      const { data, error } = await supabase.rpc("get_times_list");
      if (error) throw error;
      return ((data as any[]) || []).map((t) => ({ id: t.id, nome: t.nome }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
