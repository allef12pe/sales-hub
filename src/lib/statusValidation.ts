import { supabase } from "@/integrations/supabase/client";
import type { EtapaDadosCampo } from "@/hooks/useStatusFormulario";

const ENTITY_NAMES: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
  contrato: "Contrato",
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

/**
 * Considera campo "faltante" quando:
 * - cardinalidade single: valor vazio/nulo.
 * - cardinalidade multi: nenhuma linha existe OU alguma linha tem valor vazio
 *   OU min_count > linhas existentes.
 */
export function getMissingRequiredFields(fields: EtapaDadosCampo[]) {
  return fields.filter((campo) => {
    if (campo.cardinalidade === "multi") {
      const rows = campo.rows ?? [];
      const minCount = campo.min_count ?? 0;
      if (rows.length === 0) return true;
      if (minCount > 0 && rows.length < minCount) return true;
      return rows.some((r) => !(r.valor ?? "").toString().trim());
    }
    return !(campo.valor ?? "").toString().trim();
  });
}

export function buildMissingFieldsMessage(fields: EtapaDadosCampo[]) {
  return fields
    .map((campo) => {
      const origem = campo.entidade_origem ? `${ENTITY_NAMES[campo.entidade_origem] ?? campo.entidade_origem}: ` : "";
      return `${origem}${campo.label}`;
    })
    .join(", ");
}
