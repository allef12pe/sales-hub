import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { mockVendaSummary } from "@/test/msw/handlers";
import { VendaCard, VendaCardSkeleton } from "../components/venda-card";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("VendaCard", () => {
  it("exibe nome do lead e empresa", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    expect(screen.getByText("João Empresário")).toBeInTheDocument();
    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
  });

  it("exibe leadNumber formatado", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("exibe valor formatado em BRL", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    expect(screen.getByText(/15\.000,00|15000/)).toBeInTheDocument();
  });

  it("exibe produto quando presente", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    expect(screen.getByText("Produto Premium")).toBeInTheDocument();
  });

  it("exibe closer e sdr", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    expect(screen.getByText(/Closer Costa/)).toBeInTheDocument();
    expect(screen.getByText(/SDR Silva/)).toBeInTheDocument();
  });

  it("link aponta para /vendas/:id", () => {
    render(<VendaCard venda={mockVendaSummary} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/vendas/1");
  });

  it("exibe — quando valor é null", () => {
    render(<VendaCard venda={{ ...mockVendaSummary, valor: null }} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("VendaCardSkeleton", () => {
  it("renderiza skeleton com animate-pulse", () => {
    const { container } = render(<VendaCardSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
