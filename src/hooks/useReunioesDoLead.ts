import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PaginatedReuniao } from "./useReunioesPaginated";

export function useReunioesDoLead(leadId: number | null) {
  return useQuery({
    queryKey: ["reunioes-by-lead", leadId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_reunioes_by_lead" as any, {
        p_lead_id: leadId,
      });
      if (error) throw error;
      return (data as unknown as Omit<PaginatedReuniao, "total_count">[]) ?? [];
    },
    enabled: !!leadId,
  });
}
