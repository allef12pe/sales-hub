import { describe, it, expect } from "vitest";
import { buildEtapaPayload } from "@/components/shared/dynamicFormBuilderUtils";
import type { EtapaDadosCampo } from "@/hooks/useStatusFormulario";

const pagamentoGroup: EtapaDadosCampo = {
  entidade_atributo_id: -1,
  code: "pagamento",
  label: "Pagamentos",
  dado_tipo: "group",
  ui_control: null,
  lookup_config: null,
  cardinalidade: "multi_group",
  min_count: 0,
  ordem: 0,
  obrigatorio: false,
  opcoes: [],
  entidade_origem: "pagamento",
  editavel: true,
  visivel: true,
  permissao_ver: null,
  permissao_editar: null,
  render_config: null,
  valor: null,
  campos: [],
  registros: [],
  lista_config: null,
};

const singleCampo: EtapaDadosCampo = {
  entidade_atributo_id: 99,
  code: "fechou_na_chamada",
  label: "Fechou na chamada",
  dado_tipo: "boolean",
  ui_control: "boolean",
  cardinalidade: "single",
  ordem: 1,
  obrigatorio: false,
  opcoes: [],
  entidade_origem: "won",
  editavel: true,
  visivel: true,
  permissao_ver: null,
  permissao_editar: null,
  render_config: null,
  valor: null,
};

describe("Vendas — buildEtapaPayload (RPC save_etapa_dados)", () => {
  it("envelopa multi_group com a chave `__group_<entidade_origem>__`", () => {
    const payload = buildEtapaPayload(
      [pagamentoGroup],
      {},
      {
        pagamento: [
          { id: null, valores: { forma_pagamento: "pix", valor_pagamento: "100" } },
        ],
      },
    );
    expect(payload).toHaveProperty("__group_pagamento__");
    expect(payload).not.toHaveProperty("pagamento");
    expect(Array.isArray((payload as any).__group_pagamento__)).toBe(true);
    expect((payload as any).__group_pagamento__[0].valores.forma_pagamento).toBe("pix");
  });

  it("mantém singles com o `code` curto, sem envelopar", () => {
    const payload = buildEtapaPayload(
      [singleCampo],
      { fechou_na_chamada: "true" },
      {},
    );
    expect(payload).toEqual({ fechou_na_chamada: "true" });
  });

  it("registros novos (id=null) são preservados para INSERT na RPC", () => {
    const payload = buildEtapaPayload(
      [pagamentoGroup],
      {},
      {
        pagamento: [
          { id: null, valores: { forma_pagamento: "boleto" } },
          { id: 42, valores: { forma_pagamento: "cartao" } },
        ],
      },
    );
    const arr = (payload as any).__group_pagamento__;
    expect(arr).toHaveLength(2);
    expect(arr[0].id).toBeNull();
    expect(arr[1].id).toBe(42);
  });
});
