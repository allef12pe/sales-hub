import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LeadEtapa {
  id: number;
  nome: string;
  ordem: number;
}

export function useLeadEtapas() {
  return useQuery({
    queryKey: ["lead-etapas"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_etapas_ordered" as any);
      if (error) throw error;
      return (data as unknown as LeadEtapa[]) ?? [];
    },
  });
}
