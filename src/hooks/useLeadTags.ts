import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAllTags() {
  return useQuery({
    queryKey: ["all-tags"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_all_tags" as any);
      if (error) throw error;
      return ((data as any[]) || []).map((r) => r.tag as string);
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useAddLeadTag(leadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tag: string) => {
      const { error } = await supabase.rpc("add_lead_tag" as any, {
        p_lead_id: leadId,
        p_tag: tag,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead-detail", leadId] });
      qc.invalidateQueries({ queryKey: ["all-tags"] });
    },
  });
}

export function useRemoveLeadTag(leadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tag: string) => {
      const { error } = await supabase.rpc("remove_lead_tag" as any, {
        p_lead_id: leadId,
        p_tag: tag,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead-detail", leadId] });
    },
  });
}
