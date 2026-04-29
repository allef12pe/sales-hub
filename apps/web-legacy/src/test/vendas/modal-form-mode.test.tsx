import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { EntityRecordModal } from "@/components/shared/EntityRecordModal";
import type { EtapaDadosCampo } from "@/hooks/useStatusFormulario";

// usePermissoes is called by the modal — stub a permissive admin so the field
// is editable and we can assert the input vs. inline-edit affordance.
vi.mock("@/hooks/usePermissoes", () => ({
  usePermissoes: () => ({
    isAdmin: true,
    hasPermission: () => true,
  }),
}));

// Lookup options aren't needed here — make sure no network call happens.
vi.mock("@/hooks/useLookupOptions", () => ({
  useLookupOptions: () => ({ data: [], isLoading: false }),
}));

const grupo: EtapaDadosCampo = {
  entidade_atributo_id: -1,
  code: "pagamento",
  label: "Pagamento",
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
  registros: [],
  lista_config: null,
  campos: [
    {
      entidade_atributo_id: 1,
      code: "valor_pagamento",
      label: "Valor",
      dado_tipo: "numeric",
      ui_control: "number",
      cardinalidade: "single",
      ordem: 0,
      obrigatorio: true,
      opcoes: [],
      entidade_origem: "pagamento",
      editavel: true,
      visivel: true,
      permissao_ver: null,
      permissao_editar: null,
      // metadata says inline-edit, but the modal must override to "form"
      render_config: { display_mode: "inline_edit" },
    },
  ],
};

describe("Vendas — EntityRecordModal força modo form", () => {
  it("campos vazios em criação renderizam input direto, não inline-edit (lápis)", () => {
    render(
      React.createElement(EntityRecordModal, {
        open: true,
        onOpenChange: () => {},
        grupo,
        registro: null,
        onSubmit: () => {},
      }),
    );

    // Input direto presente (type=number)
    const input = document.querySelector('input[type="number"]');
    expect(input).not.toBeNull();

    // Não deve haver botão de "Editar" (lápis do inline-edit)
    expect(screen.queryByLabelText("Editar")).toBeNull();
  });
});
