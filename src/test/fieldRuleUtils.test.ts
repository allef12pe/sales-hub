import { describe, expect, it } from "vitest";
import { resolveFieldRules } from "@/components/shared/fieldRuleUtils";
import { getVisibleFieldCodesFromBlocks, resolveDynamicUiAction } from "@/components/shared/dynamicUiRuntime";
import { getWonTotalPagamentos } from "@/hooks/useWonDetail";

describe("resolveFieldRules", () => {
  const baseField = {
    entidade_atributo_id: 1,
    code: "campo_teste",
    label: "Campo teste",
    dado_tipo: "text",
    ordem: 1,
    obrigatorio: true,
    opcoes: [],
    visivel: true,
    editavel: true,
    permissao_ver: "campo.ver",
    permissao_editar: "campo.editar",
    render_config: null,
  };

  it("mostra campo obrigatório sem permissão como pendente read-only", () => {
    const rules = resolveFieldRules(baseField, {
      value: "",
      permissionContext: {
        isAdmin: false,
        hasPermission: () => false,
      },
    });

    expect(rules.shouldRender).toBe(true);
    expect(rules.canEdit).toBe(false);
    expect(rules.missing).toBe(true);
    expect(rules.showRestrictedMissing).toBe(true);
  });

  it("não considera faltante quando há valor preenchido", () => {
    const rules = resolveFieldRules(baseField, {
      value: "ok",
      permissionContext: {
        isAdmin: false,
        hasPermission: () => true,
      },
    });

    expect(rules.missing).toBe(false);
    expect(rules.canEdit).toBe(true);
  });

  it("oculta campo restrito quando restricted missing está desabilitado", () => {
    const rules = resolveFieldRules(baseField, {
      value: "",
      allowRestrictedMissing: false,
      permissionContext: {
        isAdmin: false,
        hasPermission: () => false,
      },
    });

    expect(rules.shouldRender).toBe(false);
    expect(rules.showRestrictedMissing).toBe(false);
  });
});

describe("dynamicUiRuntime", () => {
  const baseField = {
    entidade_atributo_id: 1,
    code: "link_comprovante",
    label: "Comprovante",
    dado_tipo: "text",
    ordem: 1,
    obrigatorio: false,
    opcoes: [],
    visivel: true,
    editavel: true,
    permissao_ver: "pagamento.ver",
    permissao_editar: "pagamento.editar",
    render_config: null,
  };

  it("bloqueia ação upload sem permissão de edição", () => {
    const resolved = resolveDynamicUiAction(
      { type: "upload:link_comprovante", label: "Anexar" },
      [baseField],
      {},
      {
        permissionContext: {
          isAdmin: false,
          hasPermission: () => false,
        },
      },
    );

    expect(resolved?.canRender).toBe(false);
    expect(resolved?.canExecute).toBe(false);
  });

  it("retorna apenas campos visíveis definidos no bloco", () => {
    const visible = getVisibleFieldCodesFromBlocks(
      [{ type: "card", children: [{ type: "field", campo: "link_comprovante" }] }],
      [baseField],
      { link_comprovante: "arquivo.pdf" },
      {
        permissionContext: {
          isAdmin: false,
          hasPermission: () => true,
        },
      },
    );

    expect(visible).toEqual(["link_comprovante"]);
  });
});

describe("getWonTotalPagamentos", () => {
  it("soma apenas pagamentos ativos", () => {
    expect(
      getWonTotalPagamentos([
        { valor: 1000 },
        { valor: 500.5, deletado: false },
        { valor: 250, deletado: true },
      ]),
    ).toBe(1500.5);
  });
});