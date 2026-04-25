import type { EtapaDadosCampo, MultiGroupRegistro } from "@/hooks/useStatusFormulario";
import type { WonPagamento } from "@/hooks/useWonPagamentos";
import type { PermissionContext } from "./fieldRuleUtils";
import { resolveFieldRules } from "./fieldRuleUtils";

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
      payload[c.code] = (groupValues[c.code] ?? []).map((r) => ({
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