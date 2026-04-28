import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LeadDetailView } from "../components/lead-detail";
import { type LeadDetail } from "@sales-hub/contracts";

const mockLead: LeadDetail = {
  id: "1",
  leadNumber: "42",
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: "11999999999",
  empresa: "Empresa Ltda",
  faturamento: "500k-1M",
  source: "google",
  sourceTag: "cpc",
  campaign: "leads-2024",
  pagina: "landing-v2",
  possui100k: true,
  sdrName: "Ana SDR",
  sdrId: "10",
  closerId: "20",
  assigneeId: null,
  creatorId: "10",
  duplicado: false,
  status: { id: "1", status: "Novo", ordem: 1, descricao: null },
  etapa: { id: "2", nome: "Qualificado", ordem: 2, descricao: null },
  tags: ["importador", "decisor"],
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: "2024-01-16T10:00:00.000Z",
};

describe("LeadDetailView", () => {
  it("exibe nome e empresa no cabeçalho", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("João Empresário")).toBeInTheDocument();
    // Empresa aparece tanto no cabeçalho quanto na seção de contato
    expect(screen.getAllByText("Empresa Ltda").length).toBeGreaterThanOrEqual(1);
  });

  it("exibe o leadNumber formatado", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("#42")).toBeInTheDocument();
  });

  it("exibe badge de status e etapa", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("Novo")).toBeInTheDocument();
    expect(screen.getByText("Qualificado")).toBeInTheDocument();
  });

  it("exibe todas as tags do lead", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("importador")).toBeInTheDocument();
    expect(screen.getByText("decisor")).toBeInTheDocument();
  });

  it("exibe os campos de contato", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("joao@empresa.com")).toBeInTheDocument();
    expect(screen.getByText("11999999999")).toBeInTheDocument();
  });

  it("exibe 'Sim' para possui100k=true", () => {
    render(<LeadDetailView lead={mockLead} />);
    expect(screen.getByText("Sim")).toBeInTheDocument();
  });

  it("exibe '—' para campos nulos", () => {
    const leadSemCloser = { ...mockLead, telefone: null };
    render(<LeadDetailView lead={leadSemCloser} />);
    // Deve ter múltiplos "—" para campos nulos
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("exibe 'Lead sem nome' quando nome é nulo", () => {
    render(<LeadDetailView lead={{ ...mockLead, nome: null }} />);
    expect(screen.getByText("Lead sem nome")).toBeInTheDocument();
  });
});
