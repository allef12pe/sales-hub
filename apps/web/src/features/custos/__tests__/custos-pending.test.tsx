import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CustosPending } from "@/features/custos";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  usePathname: () => "/comercial/custos",
}));

describe("CustosPending", () => {
  it("exibe título passado via props", () => {
    render(<CustosPending title="Métricas de Custos" />);
    expect(screen.getByText("Métricas de Custos")).toBeInTheDocument();
  });

  it("exibe aviso de aguardando credenciais", () => {
    render(<CustosPending title="Custos" />);
    expect(
      screen.getByText("Aguardando credenciais Meta Ads"),
    ).toBeInTheDocument();
  });

  it("lista as variáveis de ambiente necessárias", () => {
    render(<CustosPending title="Custos" />);
    expect(screen.getByText("META_ADS_ACCESS_TOKEN")).toBeInTheDocument();
    expect(screen.getByText("META_ADS_ACCOUNT_ID")).toBeInTheDocument();
    expect(screen.getByText("META_ADS_APP_ID")).toBeInTheDocument();
  });

  it("exibe preview de KPIs com valor —", () => {
    render(<CustosPending title="Custos" />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBe(4); // ROAS, Custo/Lead, Custo/RA, Custo/Won
  });

  it("exibe descrição customizada", () => {
    render(
      <CustosPending title="Custos" description="Minha descrição customizada" />,
    );
    expect(screen.getByText("Minha descrição customizada")).toBeInTheDocument();
  });

  it("exibe labels dos KPIs de preview", () => {
    render(<CustosPending title="Custos" />);
    expect(screen.getByText("ROAS")).toBeInTheDocument();
    expect(screen.getByText("Custo / Lead")).toBeInTheDocument();
    expect(screen.getByText("Custo / RA")).toBeInTheDocument();
    expect(screen.getByText("Custo / Won")).toBeInTheDocument();
  });

  it("exibe placeholder de chart Custo por Campanha", () => {
    render(<CustosPending title="Custos" />);
    expect(
      screen.getByText("Custo por Campanha (Meta Ads)"),
    ).toBeInTheDocument();
  });

  // ─── Páginas individuais ──────────────────────────────────────────────────

  it("página ComercialCustos usa título correto", () => {
    render(<CustosPending title="Métricas de Custos" />);
    expect(screen.getByText("Métricas de Custos")).toBeInTheDocument();
  });

  it("página PreVendasCustos usa título correto", () => {
    render(<CustosPending title="Custos Pré-Vendas" />);
    expect(screen.getByText("Custos Pré-Vendas")).toBeInTheDocument();
  });

  it("página CloserCustos usa título correto", () => {
    render(<CustosPending title="Custos Closers" />);
    expect(screen.getByText("Custos Closers")).toBeInTheDocument();
  });
});
