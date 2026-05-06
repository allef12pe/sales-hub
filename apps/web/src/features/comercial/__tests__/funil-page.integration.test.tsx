import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { mockLeadsMetrics } from "@/test/msw/handlers";
import { renderWithQuery } from "@/test/render-with-query";
import ComercialFunilPage from "@/app/(authenticated)/comercial/funil/page";
import { PipelineBarChart, ConversionTable } from "@/features/comercial/components/funil-chart";
import { mockAtendimentoMetrics } from "@/test/msw/handlers";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  usePathname: () => "/comercial/funil",
}));

// ─── Page tests ───────────────────────────────────────────────────────────────

describe("ComercialFunilPage", () => {
  it("exibe título da página", () => {
    renderWithQuery(<ComercialFunilPage />);
    expect(screen.getByText("Funil Comercial")).toBeInTheDocument();
  });

  it("renderiza tabs Métricas, Analytics e Comparação", () => {
    renderWithQuery(<ComercialFunilPage />);
    expect(screen.getByRole("tab", { name: "Métricas" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Analytics" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Comparação" })).toBeInTheDocument();
  });

  it("exibe card ROAS quando dados carregados", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() =>
      expect(screen.getByText("Return on Ad Spend")).toBeInTheDocument(),
    );
  });

  it("exibe card de Faturamento Total", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() =>
      expect(screen.getByText("Faturamento Total")).toBeInTheDocument(),
    );
  });

  it("exibe card de Faturamento Atual com estornos", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() =>
      expect(screen.getByText("Faturamento Atual")).toBeInTheDocument(),
    );
  });

  it("exibe card de Ticket Médio com BLACK e XP", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() => {
      expect(screen.getByText("Ticket Médio")).toBeInTheDocument();
      expect(screen.getByText("BLACK")).toBeInTheDocument();
      expect(screen.getByText("XP")).toBeInTheDocument();
    });
  });

  it("exibe chart Leads por Anúncio Top 5", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() =>
      expect(screen.getByText("Leads por Anúncio (Top 5)")).toBeInTheDocument(),
    );
  });

  it("exibe filtros de campanha/conjunto/anúncio", async () => {
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(() => {
      expect(screen.getByText("Todas as campanhas")).toBeInTheDocument();
      expect(screen.getByText("Todos os conjuntos")).toBeInTheDocument();
      expect(screen.getByText("Todos os anúncios")).toBeInTheDocument();
    });
  });

  it("exibe erro quando dashboard API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/metrics/funil/dashboard", () =>
        HttpResponse.error(),
      ),
    );
    renderWithQuery(<ComercialFunilPage />);
    await waitFor(
      () =>
        expect(
          screen.getByText(/Erro ao carregar métricas do funil/i),
        ).toBeInTheDocument(),
      { timeout: 3000 },
    );
  });
});

// ─── ConversionTable unit tests (componentes legados ainda existem) ───────────

describe("ConversionTable", () => {
  it("exibe taxa de RA/Leads", () => {
    renderWithQuery(<ConversionTable data={mockAtendimentoMetrics} />);
    expect(screen.getByText("12.0%")).toBeInTheDocument();
  });

  it("exibe taxa de Won/RR", () => {
    renderWithQuery(<ConversionTable data={mockAtendimentoMetrics} />);
    expect(screen.getByText("35.7%")).toBeInTheDocument();
  });
});

// ─── PipelineBarChart unit test ───────────────────────────────────────────────

describe("PipelineBarChart", () => {
  it("exibe mensagem quando pipeline está vazio", () => {
    renderWithQuery(<PipelineBarChart data={[]} />);
    expect(
      screen.getByText("Nenhum dado de pipeline disponível."),
    ).toBeInTheDocument();
  });

  it("renderiza sem erros com dados", () => {
    renderWithQuery(<PipelineBarChart data={mockLeadsMetrics.porEtapa} />);
    expect(screen.getByText("Pipeline por Etapa")).toBeInTheDocument();
  });
});
