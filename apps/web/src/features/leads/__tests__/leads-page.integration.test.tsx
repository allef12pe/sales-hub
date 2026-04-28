/**
 * Teste de integração — LeadsPage
 *
 * Testa a página completa: renderização, fetch via MSW,
 * interação com filtros e estados de loading/erro.
 *
 * MSW intercepta as chamadas fetch reais (sem mock de módulo),
 * garantindo que o fluxo API client → hook → componente funcione ponta a ponta.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClientProvider } from "@tanstack/react-query";
import LeadsPage from "@/app/(authenticated)/leads/page";
import { createTestQueryClient } from "@/test/render-with-query";
import { server } from "@/test/msw/server";
import { mockListResponse } from "@/test/msw/handlers";

function renderLeadsPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <LeadsPage />
    </QueryClientProvider>,
  );
}

describe("LeadsPage — integração", () => {
  it("exibe os dados da API quando carregados com sucesso", async () => {
    renderLeadsPage();

    await waitFor(() => {
      expect(screen.getByText("João Empresário")).toBeInTheDocument();
    });

    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
    expect(screen.getByText("Novo")).toBeInTheDocument();
  });

  it("exibe o título da página", () => {
    renderLeadsPage();
    expect(screen.getByText("Leads")).toBeInTheDocument();
  });

  it("mostra skeleton enquanto carrega", () => {
    // Faz o handler demorar para responder
    server.use(
      http.get("http://localhost:4000/api/leads", async () => {
        await new Promise((r) => setTimeout(r, 200));
        return HttpResponse.json(mockListResponse);
      }),
    );

    renderLeadsPage();

    // Skeleton deve estar presente imediatamente (antes da resposta)
    const skeletons = document.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("exibe mensagem de erro quando a API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/leads", () => {
        return HttpResponse.error();
      }),
    );

    renderLeadsPage();

    await waitFor(() => {
      expect(screen.getByText(/erro ao carregar leads/i)).toBeInTheDocument();
    });
  });

  it("busca com o termo correto após digitar no filtro", async () => {
    let capturedSearch: string | null = null;
    server.use(
      http.get("http://localhost:4000/api/leads", ({ request }) => {
        const url = new URL(request.url);
        const s = url.searchParams.get("search");
        if (s) capturedSearch = s;
        return HttpResponse.json(mockListResponse);
      }),
    );

    const user = userEvent.setup();
    renderLeadsPage();

    await waitFor(() => screen.getByPlaceholderText(/buscar/i));
    await user.type(screen.getByPlaceholderText(/buscar/i), "João");

    // Aguarda o debounce (400ms) disparar e a query MSW ser capturada
    await waitFor(
      () => expect(capturedSearch).toBe("João"),
      { timeout: 2000 },
    );
  }, 10000);
});
