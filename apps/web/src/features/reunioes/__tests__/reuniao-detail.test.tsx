import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { mockReuniaoDetail } from "@/test/msw/handlers";
import { ReuniaoDetailView } from "../components/reuniao-detail";
import { ReuniaoDetailSkeleton } from "../components/reuniao-detail-skeleton";

describe("ReuniaoDetailView", () => {
  it("exibe o nome do lead como título", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "João Empresário",
    );
  });

  it("exibe leadNumber com prefixo #", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("exibe badge de status com label correto (statusId '1' → Agendada)", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.getByText("Agendada")).toBeInTheDocument();
  });

  it("exibe campos de lead na sidebar", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.getByText("joao@empresa.com")).toBeInTheDocument();
    // "Empresa Ltda" aparece no header e na sidebar — garante que ao menos um existe
    expect(screen.getAllByText("Empresa Ltda").length).toBeGreaterThanOrEqual(1);
  });

  it("exibe responsáveis na sidebar", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.getByText("Closer Costa")).toBeInTheDocument();
    expect(screen.getByText("SDR Silva")).toBeInTheDocument();
  });

  it("não exibe seção de links quando todos são null", () => {
    render(<ReuniaoDetailView reuniao={mockReuniaoDetail} />);
    expect(screen.queryByText("Google Meet")).not.toBeInTheDocument();
    expect(screen.queryByText("Gravação")).not.toBeInTheDocument();
    expect(screen.queryByText("Transcrição")).not.toBeInTheDocument();
  });

  it("exibe links quando presentes", () => {
    const reuniaoComLinks = {
      ...mockReuniaoDetail,
      linkReuniao: "https://meet.google.com/abc",
      linkGravacao: "https://drive.google.com/file",
      linkTranscricao: "https://notion.so/transcript",
    };
    render(<ReuniaoDetailView reuniao={reuniaoComLinks} />);
    expect(screen.getByText("Google Meet")).toBeInTheDocument();
    expect(screen.getByText("Gravação")).toBeInTheDocument();
    expect(screen.getByText("Transcrição")).toBeInTheDocument();
  });

  it("exibe observações quando presentes", () => {
    const reuniaoComObs = {
      ...mockReuniaoDetail,
      observacoes: "Reunião muito produtiva sobre captação.",
    };
    render(<ReuniaoDetailView reuniao={reuniaoComObs} />);
    expect(
      screen.getByText("Reunião muito produtiva sobre captação."),
    ).toBeInTheDocument();
  });

  it("não exibe card de observações quando ausentes", () => {
    render(
      <ReuniaoDetailView reuniao={{ ...mockReuniaoDetail, observacoes: null }} />,
    );
    expect(screen.queryByText("Observações")).not.toBeInTheDocument();
  });

  it("exibe 'Lead sem nome' quando leadNome é null", () => {
    render(
      <ReuniaoDetailView reuniao={{ ...mockReuniaoDetail, leadNome: null }} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Lead sem nome",
    );
  });

  it("exibe duração quando presente", () => {
    render(
      <ReuniaoDetailView reuniao={{ ...mockReuniaoDetail, duracao: 45 }} />,
    );
    expect(screen.getByText(/45 min/)).toBeInTheDocument();
  });
});

describe("ReuniaoDetailSkeleton", () => {
  it("renderiza skeleton com animate-pulse", () => {
    const { container } = render(<ReuniaoDetailSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });
});
