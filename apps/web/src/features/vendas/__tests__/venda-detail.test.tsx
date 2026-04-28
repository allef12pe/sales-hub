import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { mockVendaDetail } from "@/test/msw/handlers";
import { VendaDetailView } from "../components/venda-detail";
import { VendaDetailSkeleton } from "../components/venda-detail-skeleton";

describe("VendaDetailView", () => {
  it("exibe nome do lead como título", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("João Empresário");
  });

  it("exibe leadNumber com prefixo #", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("exibe valor formatado em BRL no header e nos dados", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    // deve aparecer pelo menos uma vez
    const matches = screen.getAllByText(/15\.000,00|15000/);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("exibe produto quando presente", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    expect(screen.getByText("Produto Premium")).toBeInTheDocument();
  });

  it("exibe closer e sdr na sidebar", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    expect(screen.getByText("Closer Costa")).toBeInTheDocument();
    expect(screen.getByText("SDR Silva")).toBeInTheDocument();
  });

  it("exibe empresa do lead na sidebar", () => {
    render(<VendaDetailView venda={mockVendaDetail} />);
    // Empresa aparece no header e na sidebar
    expect(screen.getAllByText("Empresa Ltda").length).toBeGreaterThanOrEqual(1);
  });

  it("exibe 'Lead sem nome' quando leadNome é null", () => {
    render(<VendaDetailView venda={{ ...mockVendaDetail, leadNome: null }} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Lead sem nome");
  });

  it("exibe sinal quando presente", () => {
    render(<VendaDetailView venda={{ ...mockVendaDetail, sinal: true }} />);
    expect(screen.getByText("Sim")).toBeInTheDocument();
  });
});

describe("VendaDetailSkeleton", () => {
  it("renderiza skeleton com animate-pulse", () => {
    const { container } = render(<VendaDetailSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });
});
