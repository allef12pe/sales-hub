import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { mockReuniaoSummary } from "@/test/msw/handlers";
import { ReuniaoCard, ReuniaoCardSkeleton } from "../components/reuniao-card";

// next/link requires router context — mock simplificado
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("ReuniaoCard", () => {
  it("exibe nome do lead e empresa", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);

    expect(screen.getByText("João Empresário")).toBeInTheDocument();
    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
  });

  it("exibe o leadNumber formatado", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);
    expect(screen.getByText("#42")).toBeInTheDocument();
  });

  it("exibe badge de status quando statusId está presente", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);
    // statusId "1" → "Agendada"
    expect(screen.getByText("Agendada")).toBeInTheDocument();
  });

  it("exibe closer e sdr na seção de responsáveis", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);
    expect(screen.getByText("Closer Costa")).toBeInTheDocument();
    expect(screen.getByText("SDR Silva")).toBeInTheDocument();
  });

  it("exibe duração quando disponível", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);
    expect(screen.getByText(/60min/)).toBeInTheDocument();
  });

  it("link aponta para /reunioes/:id", () => {
    render(<ReuniaoCard reuniao={mockReuniaoSummary} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/reunioes/1");
  });

  it("não exibe link da reunião quando ausente", () => {
    render(<ReuniaoCard reuniao={{ ...mockReuniaoSummary, linkReuniao: null }} />);
    expect(screen.queryByText("Abrir link")).not.toBeInTheDocument();
  });
});

describe("ReuniaoCardSkeleton", () => {
  it("renderiza skeleton com animate-pulse", () => {
    const { container } = render(<ReuniaoCardSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
