import { describe, it, expect } from "vitest";
import { pickEditablePayload, buildInitialModalValues, toRendererCampo } from "@/components/shared/dynamicFormBuilderUtils";
import type { FormularioCampo, MultiGroupRegistro } from "@/hooks/useStatusFormulario";

const baseCampo = (overrides: Partial<FormularioCampo>): FormularioCampo => ({
  entidade_atributo_id: 1,
  code: "x",
  label: "X",
  dado_tipo: "text",
  ui_control: "text",
  cardinalidade: "single",
  ordem: 0,
  obrigatorio: false,
  opcoes: [],
  editavel: true,
  visivel: true,
  permissao_ver: null,
  permissao_editar: null,
  render_config: null,
  ...overrides,
});

const camposPagamento: FormularioCampo[] = [
  baseCampo({ code: "forma_pagamento", label: "Forma", permissao_editar: "pagamento.editar" }),
  baseCampo({ code: "valor_pagamento", label: "Valor", dado_tipo: "numeric", permissao_editar: "pagamento.editar" }),
  baseCampo({ code: "parcelas", label: "Parcelas", dado_tipo: "integer", permissao_editar: "pagamento.editar" }),
  baseCampo({ code: "sinal", label: "Sinal", dado_tipo: "boolean", ui_control: "boolean", permissao_editar: "pagamento.editar" }),
  baseCampo({ code: "pago", label: "Pago", dado_tipo: "boolean", ui_control: "boolean", permissao_ver: "pagamento.validar", permissao_editar: "pagamento.validar" }),
  baseCampo({ code: "validado", label: "Validado", dado_tipo: "boolean", ui_control: "boolean", permissao_ver: "pagamento.validar", permissao_editar: "pagamento.validar" }),
];

const ctxOnlyCriarEditar = {
  isAdmin: false,
  hasPermission: (p: string) => p === "pagamento.criar" || p === "pagamento.editar",
};
const ctxAll = {
  isAdmin: false,
  hasPermission: () => true,
};
const ctxNothing = { isAdmin: false, hasPermission: () => false };

describe("pickEditablePayload — pagamento (regressão NOT NULL `pago`)", () => {
  it("usuário SEM `pagamento.validar` que cria pagamento NÃO envia `pago` nem `validado`", () => {
    const valores = {
      forma_pagamento: "pix",
      valor_pagamento: "1000",
      parcelas: "1",
      sinal: "false",
      pago: "",
      validado: "",
    };
    const out = pickEditablePayload(camposPagamento, valores, ctxOnlyCriarEditar, { isNewRecord: true });
    expect(out).not.toHaveProperty("pago");
    expect(out).not.toHaveProperty("validado");
    expect(out.forma_pagamento).toBe("pix");
    expect(out.valor_pagamento).toBe("1000");
  });

  it("strings vazias em registros novos são removidas do payload (deixa DEFAULT do banco agir)", () => {
    const valores = { forma_pagamento: "", valor_pagamento: "100", parcelas: "" };
    const out = pickEditablePayload(camposPagamento, valores, ctxAll, { isNewRecord: true });
    expect(out).not.toHaveProperty("forma_pagamento");
    expect(out).not.toHaveProperty("parcelas");
    expect(out.valor_pagamento).toBe("100");
  });

  it("em UPDATE (isNewRecord=false), strings vazias são preservadas — usuário pode limpar campo", () => {
    const valores = { forma_pagamento: "", valor_pagamento: "100" };
    const out = pickEditablePayload(camposPagamento, valores, ctxAll, { isNewRecord: false });
    expect(out.forma_pagamento).toBe("");
    expect(out.valor_pagamento).toBe("100");
  });

  it("usuário sem nenhuma permissão de edição não envia nada", () => {
    const out = pickEditablePayload(camposPagamento, { forma_pagamento: "pix" }, ctxNothing, { isNewRecord: true });
    expect(Object.keys(out)).toHaveLength(0);
  });

  it("usuário COM `pagamento.validar` editando registro existente envia `pago`", () => {
    const out = pickEditablePayload(camposPagamento, { pago: "true" }, ctxAll, { isNewRecord: false });
    expect(out.pago).toBe("true");
  });
});

describe("buildInitialModalValues — única fonte de inicialização do modal", () => {
  it("preenche todos os codes definidos em `campos`, mesmo ausentes no registro", () => {
    const reg: MultiGroupRegistro = { id: null, valores: { forma_pagamento: "pix" } };
    const v = buildInitialModalValues(camposPagamento, reg);
    expect(v.forma_pagamento).toBe("pix");
    expect(v.valor_pagamento).toBe("");
    expect(v.pago).toBe("");
  });

  it("aceita registro nulo (criação) — tudo string vazia", () => {
    const v = buildInitialModalValues(camposPagamento, null);
    camposPagamento.forEach((c) => expect(v[c.code]).toBe(""));
  });
});

describe("toRendererCampo — única forma de cast para FieldRenderer", () => {
  it("força cardinalidade single e respeita `editable`", () => {
    const r = toRendererCampo(camposPagamento[0], "pix", { editable: false });
    expect(r.cardinalidade).toBe("single");
    expect(r.editavel).toBe(false);
    expect(r.valor).toBe("pix");
  });

  it("forceFormMode adiciona display_mode='form' ao render_config", () => {
    const r = toRendererCampo(camposPagamento[0], "", { forceFormMode: true });
    const rc = (r.render_config ?? {}) as Record<string, unknown>;
    expect(rc.display_mode).toBe("form");
  });
});
