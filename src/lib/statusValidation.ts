import { supabase } from "@/integrations/supabase/client";
import type { EtapaDadosCampo } from "@/hooks/useStatusFormulario";
import { resolveFieldRules } from "@/components/shared/fieldRuleUtils";
import { usePermissoes } from "@/hooks/usePermissoes";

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

  const { data, error } = await supabase.rpc("get_etapa_dados", {
    p_entidade_tipo: entidadeTipo,
    p_entity_id: entityId,
    p_status_id: statusId,
  } as never);

  if (error) throw error;

  // For multi_group keep if min_count>0 OR any inner field is required
  return (((data as unknown as EtapaDadosCampo[] | null) ?? [])).filter((campo) => {
    if (campo.cardinalidade === "multi_group") {
      if ((campo.min_count ?? 0) > 0) return true;
      return (campo.campos ?? []).some((c) => c.obrigatorio);
    }
    return campo.obrigatorio;
  });
}

/**
 * Considera campo "faltante" quando:
 * - single: valor vazio/nulo.
 * - multi (legacy): nenhuma linha existe / linha vazia / min_count > linhas.
 * - multi_group: registros < min_count OU algum registro tem campo obrigatório vazio.
 */
export function getMissingRequiredFields(fields: EtapaDadosCampo[]) {
  const permissionContext = getPermissionContext();
  return fields.filter((campo) => {
    if (campo.cardinalidade === "multi_group") {
      const registros = campo.registros ?? [];
      const minCount = campo.min_count ?? 0;
      const requiredFields = (campo.campos ?? []).filter((c) => c.obrigatorio);

      if (minCount > 0 && registros.length < minCount) return true;
      if (registros.length === 0) return minCount > 0;
      return registros.some((r) =>
        requiredFields.some((field) =>
          resolveFieldRules(field, {
            value: (r.valores?.[field.code] ?? "") as string,
            isNewRecord: r.id == null,
              permissionContext,
          }).missing,
        ),
      );
    }

    if (campo.cardinalidade === "multi") {
      const rows = campo.rows ?? [];
      const minCount = campo.min_count ?? 0;
      if (rows.length === 0) return true;
      if (minCount > 0 && rows.length < minCount) return true;
      return rows.some((r) => !(r.valor ?? "").toString().trim());
    }

    return resolveFieldRules(campo, { value: campo.valor ?? "", permissionContext }).missing;
  });
}

export function buildMissingFieldsMessage(fields: EtapaDadosCampo[]) {
  return fields
    .map((campo) => {
      const origem = campo.entidade_origem ? `${ENTITY_NAMES[campo.entidade_origem] ?? campo.entidade_origem}: ` : "";
      const rules = resolveFieldRules(campo, { value: campo.valor ?? "", permissionContext: getPermissionContext() });
      const suffix = rules.showRestrictedMissing ? " (sem permissão para editar)" : "";
      return `${origem}${campo.label}${suffix}`;
    })
    .join(", ");
}

function getPermissionContext() {
  try {
    const { hasPermission, isAdmin } = usePermissoes();
    return { hasPermission, isAdmin };
  } catch {
    return undefined;
  }
}
