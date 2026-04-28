import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LeadsTable } from "../components/leads-table";
import { type ListLeadsResponse } from "@sales-hub/contracts";

const mockLead = {
  id: "1",
  leadNumber: "42",
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: "11999999999",
  empresa: "Empresa Ltda",
  faturamento: "500k-1M",
  source: "google",
  campaign: "leads-2024",
  possui100k: true,
  sdrName: "Ana SDR",
  status: { id: "1", status: "Novo", ordem: 1, descricao: null },
  etapa: { id: "2", nome: "Qualificado", ordem: 2, descricao: null },
  tags: ["importador"],
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: "2024-01-16T10:00:00.000Z",
};

const mockData: ListLeadsResponse = {
  data: [mockLead],
  page: 1,
  pageSize: 25,
  total: 1,
  totalPages: 1,
};

const emptyData: ListLeadsResponse = {
  data: [],
  page: 1,
  pageSize: 25,
  total: 0,
  totalPages: 0,
};

describe("LeadsTable", () => {
  it("renderiza o nome e empresa do lead", () => {
    render(<LeadsTable data={mockData} search="" />);

    expect(screen.getByText("João Empresário")).toBeInTheDocument();
    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
  });

  it("renderiza o leadNumber como link", () => {
    render(<LeadsTable data={mockData} search="" />);

    const link = screen.getAllByRole("link", { name: /42/ })[0];
    expect(link).toHaveAttribute("href", "/leads/42");
  });

  it("renderiza o badge de status", () => {
    render(<LeadsTable data={mockData} search="" />);

    expect(screen.getByText("Novo")).toBeInTheDocument();
  });

  it("mostra empty state sem busca ativa", () => {
    render(<LeadsTable data={emptyData} search="" />);

    expect(
      screen.getByText("Nenhum lead cadastrado ainda."),
    ).toBeInTheDocument();
  });

  it("mostra empty state com busca ativa", () => {
    render(<LeadsTable data={emptyData} search="João" />);

    expect(
      screen.getByText("Nenhum lead encontrado para essa busca."),
    ).toBeInTheDocument();
  });
});
