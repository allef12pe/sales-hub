import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useUpdateLeadAssignee(leadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (assigneeId: number) => {
      const { error } = await supabase.rpc("update_lead_assignee" as any, {
        p_lead_id: leadId,
        p_assignee_id: assigneeId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead-detail", leadId] });
    },
  });
}

export function useUpdateLeadStatus(leadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (statusId: number | null) => {
      const { error } = await supabase.rpc("update_lead_status_id" as any, {
        p_lead_id: leadId,
        p_status_id: statusId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead-detail", leadId] });
    },
  });
}

export function useUpdateLeadEtapa(leadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (etapaId: number) => {
      const { error } = await supabase.rpc("update_lead_etapa" as any, {
        p_lead_id: leadId,
        p_etapa_id: etapaId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead-detail", leadId] });
    },
  });
}
