import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { mockReuniaoFeedback } from "@/test/msw/handlers";
import { renderWithQuery } from "@/test/render-with-query";
import ReuniaoRealizadaPage from "@/app/(authenticated)/reuniao-realizada/page";

// ─── Mock Next.js navigation ──────────────────────────────────────────────────

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  useParams: () => ({ id: "2" }),
}));

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("Reunião Realizada — página principal", () => {
  it("exibe título da página", () => {
    renderWithQuery(<ReuniaoRealizadaPage />);
    expect(screen.getByText("Registrar Reunião Realizada")).toBeInTheDocument();
  });

  it("exibe seção de pendentes de feedback quando há reuniões", async () => {
    renderWithQuery(<ReuniaoRealizadaPage />);

    await waitFor(() =>
      expect(screen.getByText("Aguardando preenchimento de perfil")).toBeInTheDocument(),
    );
  });

  it("exibe card com nome do lead pendente", async () => {
    renderWithQuery(<ReuniaoRealizadaPage />);

    await waitFor(() =>
      expect(screen.getByText("Maria Empresária")).toBeInTheDocument(),
    );
  });

  it("exibe badge com contagem de pendentes", async () => {
    renderWithQuery(<ReuniaoRealizadaPage />);

    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
    });
  });

  it("não exibe seção de pendentes quando lista está vazia", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes/realizada/pendentes", () =>
        HttpResponse.json({ data: [], total: 0 }),
      ),
    );

    renderWithQuery(<ReuniaoRealizadaPage />);

    await waitFor(() => {
      expect(
        screen.queryByText("Aguardando preenchimento de perfil"),
      ).not.toBeInTheDocument();
    });
  });

  it("exibe erro quando API de pendentes falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes/realizada/pendentes", () =>
        HttpResponse.error(),
      ),
    );

    renderWithQuery(<ReuniaoRealizadaPage />);

    // Seção de pendentes não deve aparecer em caso de erro (data undefined)
    await waitFor(() => {
      expect(
        screen.queryByText("Aguardando preenchimento de perfil"),
      ).not.toBeInTheDocument();
    });
  });
});

// ─── Feedback form ─────────────────────────────────────────────────────────────

import { ReuniaoFeedbackForm } from "@/features/reuniao-realizada";

describe("ReuniaoFeedbackForm", () => {
  it("exibe nome do lead no header", () => {
    renderWithQuery(
      <ReuniaoFeedbackForm data={mockReuniaoFeedback} />,
    );

    expect(screen.getByText("Maria Empresária")).toBeInTheDocument();
  });

  it("exibe abas de seções", () => {
    renderWithQuery(
      <ReuniaoFeedbackForm data={mockReuniaoFeedback} />,
    );

    expect(screen.getByText("BANT")).toBeInTheDocument();
    expect(screen.getByText("Comportamental")).toBeInTheDocument();
    expect(screen.getByText("Negócio")).toBeInTheDocument();
    expect(screen.getByText("Observações")).toBeInTheDocument();
  });

  it("exibe botão de salvar", () => {
    renderWithQuery(
      <ReuniaoFeedbackForm data={mockReuniaoFeedback} />,
    );

    expect(screen.getByRole("button", { name: /salvar feedback/i })).toBeInTheDocument();
  });

  it("exibe empresa do lead", () => {
    renderWithQuery(
      <ReuniaoFeedbackForm data={mockReuniaoFeedback} />,
    );

    expect(screen.getByText("Tech Ltda")).toBeInTheDocument();
  });

  it("exibe campos BANT na aba padrão", () => {
    renderWithQuery(
      <ReuniaoFeedbackForm data={mockReuniaoFeedback} />,
    );

    expect(screen.getByText(/Budget/i)).toBeInTheDocument();
    expect(screen.getByText(/Authority/i)).toBeInTheDocument();
    expect(screen.getByText(/Need/i)).toBeInTheDocument();
    expect(screen.getByText(/Timing/i)).toBeInTheDocument();
  });
});
