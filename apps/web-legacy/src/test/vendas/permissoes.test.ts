import { describe, it, expect } from "vitest";
import { resolveFieldRules, resolveMultiGroupRecordRules } from "@/components/shared/fieldRuleUtils";
import type { FormularioCampo } from "@/hooks/useStatusFormulario";

const baseCampo: FormularioCampo = {
  entidade_atributo_id: 1,
  code: "validado",
  label: "Validado",
  dado_tipo: "boolean",
  ui_control: "boolean",
  cardinalidade: "single",
  ordem: 0,
  obrigatorio: false,
  opcoes: [],
  editavel: true,
  visivel: true,
  permissao_ver: "pagamento.validar",
  permissao_editar: "pagamento.validar",
  render_config: null,
};

// Admin SEM a permissão herdada — o motor não bypassa por isAdmin.
const ctxAdminSemPerm = { isAdmin: true, hasPermission: () => false };
// Admin COM permissão herdada via permissoes_padrao (caso real em produção).
const ctxAdminComPerm = { isAdmin: true, hasPermission: () => true };
const ctxValidator = { isAdmin: false, hasPermission: (p: string) => p === "pagamento.validar" };
const ctxNobody = { isAdmin: false, hasPermission: () => false };

describe("Vendas — permissões por atributo (campo `validado`)", () => {
  it("usuário sem `pagamento.validar` não pode editar `validado`", () => {
    const rules = resolveFieldRules(baseCampo, { value: "false", permissionContext: ctxNobody });
    expect(rules.canEdit).toBe(false);
  });

  it("usuário com `pagamento.validar` pode editar `validado`", () => {
    const rules = resolveFieldRules(baseCampo, { value: "false", permissionContext: ctxValidator });
    expect(rules.canEdit).toBe(true);
  });

  it("admin SEM `pagamento.validar` herdada NÃO bypassa: campo escondido", () => {
    const rules = resolveFieldRules(baseCampo, {
      value: "false",
      permissionContext: ctxAdminSemPerm,
      allowRestrictedMissing: false,
    });
    expect(rules.canSee).toBe(false);
    expect(rules.canEdit).toBe(false);
    expect(rules.shouldRender).toBe(false);
  });

  it("admin COM `pagamento.validar` herdada vê e edita normalmente", () => {
    const rules = resolveFieldRules(baseCampo, { value: "false", permissionContext: ctxAdminComPerm });
    expect(rules.canSee).toBe(true);
    expect(rules.canEdit).toBe(true);
  });

  it("usuário sem `permissao_ver` não consegue visualizar (canSee=false)", () => {
    const rules = resolveFieldRules(baseCampo, { value: "false", permissionContext: ctxNobody });
    expect(rules.canSee).toBe(false);
  });
});

describe("Vendas — ação delete por permissão", () => {
  const grupo = {
    campos: [baseCampo],
    actions: [{ tipo: "delete" as const, label: "Excluir pagamento", permissao: "pagamento.deletar" }],
  };

  it("sem `pagamento.deletar`: canDelete=false", () => {
    const r = resolveMultiGroupRecordRules(grupo, { permissionContext: ctxNobody });
    expect(r.canDelete).toBe(false);
  });

  it("com `pagamento.deletar`: canDelete=true", () => {
    const r = resolveMultiGroupRecordRules(grupo, {
      permissionContext: { isAdmin: false, hasPermission: (p: string) => p === "pagamento.deletar" },
    });
    expect(r.canDelete).toBe(true);
  });

  it("admin SEM `pagamento.deletar` herdada NÃO bypassa: canDelete=false", () => {
    const r = resolveMultiGroupRecordRules(grupo, { permissionContext: ctxAdminSemPerm });
    expect(r.canDelete).toBe(false);
  });

  it("admin COM `pagamento.deletar` herdada: canDelete=true", () => {
    const r = resolveMultiGroupRecordRules(grupo, { permissionContext: ctxAdminComPerm });
    expect(r.canDelete).toBe(true);
  });

  it("ação delete sem `permissao` declarada continua aberta a quem vê o registro", () => {
    const grupoSemPerm = {
      campos: [baseCampo],
      actions: [{ tipo: "delete" as const, label: "Excluir" }],
    };
    const r = resolveMultiGroupRecordRules(grupoSemPerm, { permissionContext: ctxNobody });
    expect(r.canDelete).toBe(true);
  });

  it("sem ação delete declarada: canDelete=false", () => {
    const r = resolveMultiGroupRecordRules({ campos: [baseCampo], actions: [] }, {
      permissionContext: ctxAdminComPerm,
    });
    expect(r.canDelete).toBe(false);
  });
});

describe("Vendas — `pagamento.editar` em campos do pagamento (Informações gerais)", () => {
  const formaPagamento: FormularioCampo = {
    ...baseCampo,
    code: "forma_pagamento",
    label: "Forma de Pagamento",
    dado_tipo: "text",
    ui_control: "text",
    permissao_ver: null,
    permissao_editar: "pagamento.editar",
  };

  it("usuário sem `pagamento.editar` NÃO consegue editar forma_pagamento", () => {
    const r = resolveFieldRules(formaPagamento, { value: "pix", permissionContext: ctxNobody });
    expect(r.canEdit).toBe(false);
    expect(r.canSee).toBe(true); // sem permissao_ver, ainda enxerga (read-only)
  });

  it("usuário com `pagamento.editar` consegue editar forma_pagamento", () => {
    const ctxEditor = { isAdmin: false, hasPermission: (p: string) => p === "pagamento.editar" };
    const r = resolveFieldRules(formaPagamento, { value: "pix", permissionContext: ctxEditor });
    expect(r.canEdit).toBe(true);
  });

  it("admin SEM `pagamento.editar` herdada NÃO bypassa", () => {
    const r = resolveFieldRules(formaPagamento, { value: "pix", permissionContext: ctxAdminSemPerm });
    expect(r.canEdit).toBe(false);
  });
});

