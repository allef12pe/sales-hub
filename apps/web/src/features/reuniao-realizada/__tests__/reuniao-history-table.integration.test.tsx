import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { mockReunioesListResponse } from "@/test/msw/handlers";
import { renderWithQuery } from "@/test/render-with-query";
import ReuniaoRealizadaHistoryPage from "@/app/(authenticated)/reuniao-realizada/history/page";
import HistoryIndicacaoPage from "@/app/(authenticated)/reuniao-realizada/history-indicacao/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  usePathname: () => "/reuniao-realizada/history",
}));

// ─── History geral ────────────────────────────────────────────────────────────

describe("ReuniaoRealizadaHistoryPage", () => {
  it("exibe título da página", () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);
    expect(screen.getByText("Histórico de Reuniões Realizadas")).toBeInTheDocument();
  });

  it("exibe cabeçalhos da tabela", () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);
    expect(screen.getByText("Lead")).toBeInTheDocument();
    expect(screen.getByText("Agendada")).toBeInTheDocument();
    expect(screen.getByText("Resultado")).toBeInTheDocument();
  });

  it("exibe dados da reunião na tabela", async () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);

    await waitFor(() =>
      expect(screen.getByText("João Empresário")).toBeInTheDocument(),
    );
  });

  it("exibe skeletons enquanto carrega", () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);
    // Skeletons rendered as divs while loading
    const rows = document.querySelectorAll("tbody tr");
    expect(rows.length).toBeGreaterThan(0);
  });

  it("exibe mensagem quando lista está vazia", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes", () =>
        HttpResponse.json({ ...mockReunioesListResponse, data: [], total: 0, totalPages: 0 }),
      ),
    );

    renderWithQuery(<ReuniaoRealizadaHistoryPage />);

    await waitFor(() =>
      expect(screen.getByText("Nenhuma reunião realizada encontrada.")).toBeInTheDocument(),
    );
  });

  it("exibe filtro de busca", () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);
    expect(
      screen.getByPlaceholderText("Buscar lead ou empresa..."),
    ).toBeInTheDocument();
  });

  it("exibe filtros de data", () => {
    renderWithQuery(<ReuniaoRealizadaHistoryPage />);
    expect(screen.getByText("De")).toBeInTheDocument();
    expect(screen.getByText("Até")).toBeInTheDocument();
  });
});

// ─── History indicação ────────────────────────────────────────────────────────

describe("HistoryIndicacaoPage", () => {
  it("exibe título da página de indicação", () => {
    renderWithQuery(<HistoryIndicacaoPage />);
    expect(screen.getByText("Histórico de Reuniões por Indicação")).toBeInTheDocument();
  });

  it("exibe cabeçalhos da tabela", () => {
    renderWithQuery(<HistoryIndicacaoPage />);
    expect(screen.getByText("Lead")).toBeInTheDocument();
  });

  it("envia parâmetro source=indicacao para a API", async () => {
    let capturedSource: string | null = null;

    server.use(
      http.get("http://localhost:4000/api/reunioes", ({ request }) => {
        capturedSource = new URL(request.url).searchParams.get("source");
        return HttpResponse.json(mockReunioesListResponse);
      }),
    );

    renderWithQuery(<HistoryIndicacaoPage />);
    await waitFor(() => expect(capturedSource).toBe("indicacao"));
  });

  it("exibe mensagem de vazio específica para indicação", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes", () =>
        HttpResponse.json({ ...mockReunioesListResponse, data: [], total: 0, totalPages: 0 }),
      ),
    );

    renderWithQuery(<HistoryIndicacaoPage />);

    await waitFor(() =>
      expect(screen.getByText("Nenhuma reunião de indicação encontrada.")).toBeInTheDocument(),
    );
  });
});
