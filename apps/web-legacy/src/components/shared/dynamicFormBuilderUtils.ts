import type { EtapaDadosCampo, FormularioCampo, MultiGroupRegistro } from "@/hooks/useStatusFormulario";
import type { WonPagamento } from "@/hooks/useWonPagamentos";
import type { PermissionContext } from "./fieldRuleUtils";
import { resolveFieldRules } from "./fieldRuleUtils";

/**
 * Initialize the values map for a record being shown in a modal.
 * Single source of truth — used by EntityRecordModal and any other modal
 * that edits multi_group records.
 */
export function buildInitialModalValues(
  campos: FormularioCampo[] | undefined,
  registro: MultiGroupRegistro | null,
): Record<string, string> {
  const out: Record<string, string> = {};
  (campos ?? []).forEach((c) => {
    const raw = registro?.valores?.[c.code];
    out[c.code] = raw == null ? "" : String(raw);
  });
  return out;
}

/**
 * Filter a `valores` payload to keep only fields the user is allowed to edit.
 * Empty strings are also dropped on new records so DB column DEFAULTs apply
 * (mandatory to avoid NOT NULL violations like `pago` in wons_pagamento).
 *
 * Single source of truth for "what gets sent to save_etapa_dados".
 */
export function pickEditablePayload(
  campos: FormularioCampo[] | undefined,
  valores: Record<string, string | null>,
  permissionContext: PermissionContext | undefined,
  options: { isNewRecord: boolean },
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  (campos ?? []).forEach((c) => {
    if (!(c.code in valores)) return;
    const raw = valores[c.code];
    const value = raw == null ? "" : String(raw);
    const rules = resolveFieldRules(c, {
      value,
      isNewRecord: options.isNewRecord,
      permissionContext,
      allowRestrictedMissing: false,
    });
    if (!rules.canEdit) return;
    if (options.isNewRecord && value === "") return; // let DB DEFAULT apply
    out[c.code] = raw;
  });
  return out;
}

/**
 * Build a campo object suitable for FieldRenderer when rendering a single
 * value of a multi_group record (forces single cardinality + an explicit
 * editable flag). Single source of truth — replaces the inline
 * `{ ...campo, cardinalidade: "single" }` pattern that was duplicated
 * across EntityListRenderer, EntityRecordModal and DynamicFormBuilder.
 */
export function toRendererCampo(
  campo: FormularioCampo,
  value: string,
  options: { editable?: boolean; forceFormMode?: boolean } = {},
): EtapaDadosCampo {
  const base = campo as EtapaDadosCampo;
  const renderConfig = options.forceFormMode
    ? { ...((base.render_config ?? {}) as Record<string, unknown>), display_mode: "form" }
    : base.render_config;
  return {
    ...base,
    valor: value,
    cardinalidade: "single",
    editavel: options.editable ?? base.editavel ?? true,
    render_config: renderConfig as EtapaDadosCampo["render_config"],
  };
}

export const ENTITY_LABELS: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
  contrato: "Contrato",
};

export type SingleValues = Record<string, string>;
export type GroupValues = Record<string, MultiGroupRegistro[]>;
export type PendingUploads = Record<string, Record<number, Record<string, File>>>;

export function cloneGroupValues(groupValues: GroupValues): GroupValues {
  return Object.fromEntries(
    Object.entries(groupValues).map(([groupCode, registros]) => [
      groupCode,
      registros.map((registro) => ({
        ...registro,
        valores: { ...(registro.valores ?? {}) },
      })),
    ]),
  );
}

export function validateEtapaPayload(
  campos: EtapaDadosCampo[],
  singleValues: SingleValues,
  groupValues: GroupValues,
  pendingUploads: PendingUploads,
  entidadeTipo: "won" | "lead" | "reuniao",
  permissionContext?: PermissionContext,
) {
  const missing: string[] = [];

  campos.forEach((c) => {
    if (c.cardinalidade === "multi_group") {
      const registros = groupValues[c.code] ?? [];
      const minCount = c.min_count ?? 0;
      const requiredFields = (c.campos ?? []).filter((f) => f.obrigatorio);

      if (minCount > 0 && registros.length < minCount) {
        missing.push(
          `${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem}: pelo menos ${minCount} registro(s)`,
        );
      }

      registros.forEach((r, idx) => {
        const isNewRecord = r.id == null;
        requiredFields.forEach((f) => {
          const value = (r.valores?.[f.code] ?? "").toString().trim();
          const hasPendingFile = Boolean(pendingUploads[c.code]?.[idx]?.[f.code]);
          const rules = resolveFieldRules(f, {
            value,
            pendingFile: hasPendingFile,
            isNewRecord,
            permissionContext,
          });
          if (rules.missing) {
            missing.push(
              `${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem} ${idx + 1}: ${f.label}`,
            );
          }
        });
      });

      return;
    }

    const value = singleValues[c.code] ?? "";
    const rules = resolveFieldRules(c, { value, permissionContext });
    if (rules.missing) {
      missing.push(
        `${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`,
      );
    }
  });

  return missing;
}

export function buildEtapaPayload(
  campos: EtapaDadosCampo[],
  singleValues: SingleValues,
  groupValues: GroupValues,
) {
  const payload: Record<string, unknown> = {};

  campos.forEach((c) => {
    if (c.cardinalidade === "multi_group") {
      // RPC `save_etapa_dados` expects multi_group keys wrapped as
      // `__group_<entidade_origem>__`. The UI uses the short code; wrap here.
      const origem = c.entidade_origem ?? c.code;
      const rpcKey = `__group_${origem}__`;
      payload[rpcKey] = (groupValues[c.code] ?? []).map((r) => ({
        id: r.id ?? null,
        valores: r.valores ?? {},
      }));
      return;
    }

    payload[c.code] = singleValues[c.code] ?? "";
  });

  return payload;
}

export function createSingleValues(campos: EtapaDadosCampo[]) {
  return campos.reduce<SingleValues>((acc, campo) => {
    if (campo.cardinalidade !== "multi_group") {
      acc[campo.code] = campo.valor ?? "";
    }
    return acc;
  }, {});
}

export function createGroupValues(campos: EtapaDadosCampo[]) {
  return campos.reduce<GroupValues>((acc, campo) => {
    if (campo.cardinalidade === "multi_group") {
      acc[campo.code] = (campo.registros ?? []).map((registro) => ({
        id: registro.id,
        valores: { ...(registro.valores ?? {}) },
      }));
    }
    return acc;
  }, {});
}

export function createPagamentoGroupValues(pagamentos: WonPagamento[]): MultiGroupRegistro[] {
  return pagamentos
    .filter((pagamento) => pagamento.deletado !== true)
    .map((pagamento) => ({
      id: pagamento.id,
      valores: {
        forma_pagamento: pagamento.forma_pagamento,
        valor_pagamento: String(pagamento.valor ?? ""),
        parcelas: pagamento.parcelas == null ? "" : String(pagamento.parcelas),
        sinal: pagamento.sinal ? "true" : "false",
        link_pagamento: pagamento.link_gerado ?? "",
        link_gerado: pagamento.link_gerado ? "sucesso" : "nao solicitado",
        pago: pagamento.pago ? "true" : "false",
        validado: pagamento.validado ? "true" : "false",
        validado_motivo: pagamento.validado_motivo ?? "",
        link_comprovante: pagamento.link_comprovante ?? "",
      },
    }));
}