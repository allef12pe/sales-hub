import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LeadInteresse {
  produto_id: number;
  produto_nome: string | null;
  valor_base: number | null;
  etapa: string;
  created_at: string;
}

export interface LeadDetail {
  id: number;
  created_at: string;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
  faturamento: string | null;
  source: string | null;
  campaign: string | null;
  lead_number: number | null;
  possui100k: boolean | null;
  nutshell_lead_id: number | null;
  step_submitted: number | null;
  status_id: number | null;
  status_nome: string | null;
  assignee_id: number | null;
  assignee_nome: string | null;
  sdr_id: number | null;
  sdr_nome: string | null;
  closer_id: number | null;
  closer_nome: string | null;
  creator_id: number | null;
  creator_nome: string | null;
  source_tag: string | null;
  tags: { tag: string }[];
  interesses: LeadInteresse[];
  etapa_id: number | null;
  etapa_nome: string | null;
}

function parseRow(row: LeadDetail): LeadDetail {
  if (typeof row.tags === "string") row.tags = JSON.parse(row.tags);
  if (typeof row.interesses === "string") row.interesses = JSON.parse(row.interesses);
  return row;
}

export function useLeadDetail(leadId: number | null) {
  return useQuery({
    queryKey: ["lead-detail", leadId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_detail" as any, {
        p_lead_id: leadId,
      });
      if (error) throw error;
      const rows = data as unknown as LeadDetail[];
      if (!rows?.length) return null;
      return parseRow(rows[0]);
    },
    enabled: !!leadId,
  });
}

export function useLeadIdByNumber(leadNumber: number | null) {
  return useQuery({
    queryKey: ["lead-id-by-number", leadNumber],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_id_by_number" as any, {
        p_lead_number: leadNumber,
      });
      if (error) throw error;
      const rows = data as unknown as { id: number }[];
      if (!rows?.length) return null;
      return rows[0].id;
    },
    enabled: !!leadNumber,
  });
}

export function useLeadDetailByNumber(leadNumber: number | null) {
  return useQuery({
    queryKey: ["lead-detail-by-number", leadNumber],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_lead_detail_by_number" as any, {
        p_lead_number: leadNumber,
      });
      if (error) throw error;
      const rows = data as unknown as LeadDetail[];
      if (!rows?.length) return null;
      return parseRow(rows[0]);
    },
    enabled: !!leadNumber,
  });
}
