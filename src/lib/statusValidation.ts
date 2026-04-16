import { supabase } from "@/integrations/supabase/client";
import type { EtapaDadosCampo } from "@/hooks/useStatusFormulario";

const ENTITY_NAMES: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
};

export async function getRequiredStatusFields(
  entidadeTipo: "won" | "lead" | "reuniao",
  entityId: number,
  statusId: number | null,
) {
  if (!statusId) return [] as EtapaDadosCampo[];

  const { data, error } = await supabase.rpc("get_etapa_dados" as any, {
    p_entidade_tipo: entidadeTipo,
    p_entity_id: entityId,
    p_status_id: statusId,
  });

  if (error) throw error;

  return ((data as EtapaDadosCampo[] | null) ?? []).filter((campo) => campo.obrigatorio);
}

export function getMissingRequiredFields(fields: EtapaDadosCampo[]) {
  return fields.filter((campo) => !(campo.valor ?? "").toString().trim());
}

export function buildMissingFieldsMessage(fields: EtapaDadosCampo[]) {
  return fields
    .map((campo) => {
      const origem = campo.entidade_origem ? `${ENTITY_NAMES[campo.entidade_origem] ?? campo.entidade_origem}: ` : "";
      return `${origem}${campo.label}`;
    })
    .join(", ");
}
