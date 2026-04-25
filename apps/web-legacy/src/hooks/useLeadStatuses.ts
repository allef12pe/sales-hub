import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LeadStatus {
  id: number;
  status: string;
  ordem: number;
}

export function useLeadStatuses() {
  return useQuery({
    queryKey: ["lead-statuses-ordered"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_statuses_ordered" as any);
      if (error) throw error;
      return (data as unknown as LeadStatus[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
