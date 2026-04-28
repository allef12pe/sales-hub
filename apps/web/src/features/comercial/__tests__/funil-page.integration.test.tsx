import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { mockAtendimentoMetrics, mockLeadsMetrics } from "@/test/msw/handlers";
import { renderWithQuery } from "@/test/render-with-query";
import ComercialFunilPage from "@/app/(authenticated)/comercial/funil/page";
import { ConversionFunnel, PipelineBarChart, ConversionTable } from "@/features/comercial/components/funil-chart";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/comercial/funil",
}));

// ─── Page tests ───────────────────────────────────────────────────────────────

describe("ComercialFunilPage", () => {
  it("exibe título da página", () => {
    renderWithQuery(<ComercialFunilPage />);
    expect(screen.getByText("Funil Comercial")).toBeInTheDocument();
  });

  it("exibe KPI de leads quando dados carregados", async () => {
    renderWithQuery(<ComercialFunilPage />);

    await waitFor(() =>
      expect(screen.getByText("Leads (período)")).toBeInTheDocument(),
    );
  });

  it("exibe KPI de Won quando dados carregados", async () => {
    renderWithQuery(<ComercialFunilPage />);

    await waitFor(() =>
      expect(screen.getByText("Won (fechadas)")).toBeInTheDocument(),
    );
  });

  it("exibe filtro de data range", () => {
    renderWithQuery(<ComercialFunilPage />);
    expect(screen.getByText("De")).toBeInTheDocument();
    expect(screen.getByText("Até")).toBeInTheDocument();
  });

  it("exibe tabela de taxas de conversão", async () => {
    renderWithQuery(<ComercialFunilPage />);

    await waitFor(() =>
      expect(screen.getByText("Taxas de Conversão")).toBeInTheDocument(),
    );
  });

  it("exibe mensagem de erro quando API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/metrics/atendimento", () => HttpResponse.error()),
    );

    renderWithQuery(<ComercialFunilPage />);

    await waitFor(() =>
      expect(screen.getByText(/Erro ao carregar dados do funil/i)).toBeInTheDocument(),
    );
  });
});

// ─── ConversionTable unit tests ───────────────────────────────────────────────

describe("ConversionTable", () => {
  it("exibe taxa de RA/Leads", () => {
    renderWithQuery(<ConversionTable data={mockAtendimentoMetrics} />);
    // 42/350 = 12%
    expect(screen.getByText("12.0%")).toBeInTheDocument();
  });

  it("exibe taxa de Won/RR", () => {
    renderWithQuery(<ConversionTable data={mockAtendimentoMetrics} />);
    // 10/28 = 35.7%
    expect(screen.getByText("35.7%")).toBeInTheDocument();
  });

  it("exibe linha de No-Show", () => {
    renderWithQuery(<ConversionTable data={mockAtendimentoMetrics} />);
    expect(screen.getAllByText("No-Show").length).toBeGreaterThan(0);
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
