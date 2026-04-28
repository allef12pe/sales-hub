/**
 * Teste de integração — VendasPage
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { QueryClientProvider } from "@tanstack/react-query";
import VendasPage from "@/app/(authenticated)/vendas/page";
import { createTestQueryClient } from "@/test/render-with-query";
import { server } from "@/test/msw/server";
import { mockVendasListResponse } from "@/test/msw/handlers";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <VendasPage />
    </QueryClientProvider>,
  );
}

describe("VendasPage — integração", () => {
  it("exibe título da página", () => {
    renderPage();
    expect(screen.getByText("Vendas")).toBeInTheDocument();
  });

  it("exibe dados da API quando carregados", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("João Empresário")).toBeInTheDocument();
    });

    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
    expect(screen.getByText(/15\.000,00|15000/)).toBeInTheDocument();
  });

  it("mostra skeletons enquanto carrega", () => {
    server.use(
      http.get("http://localhost:4000/api/vendas", async () => {
        await new Promise((r) => setTimeout(r, 200));
        return HttpResponse.json(mockVendasListResponse);
      }),
    );

    const { container } = renderPage();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("exibe mensagem de erro quando a API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/vendas", () => HttpResponse.error()),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/erro ao carregar vendas/i)).toBeInTheDocument();
    });
  });
});
