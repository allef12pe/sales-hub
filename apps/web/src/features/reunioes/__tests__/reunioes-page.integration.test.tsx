/**
 * Teste de integração — ReunioesPage
 *
 * Testa a página completa com MSW interceptando o fetch.
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClientProvider } from "@tanstack/react-query";
import ReunioesPage from "@/app/(authenticated)/reunioes/page";
import { createTestQueryClient } from "@/test/render-with-query";
import { server } from "@/test/msw/server";
import { mockReunioesListResponse } from "@/test/msw/handlers";

// next/link mock para jsdom
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <ReunioesPage />
    </QueryClientProvider>,
  );
}

describe("ReunioesPage — integração", () => {
  it("exibe os dados da API quando carregados com sucesso", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("João Empresário")).toBeInTheDocument();
    });

    expect(screen.getByText("Empresa Ltda")).toBeInTheDocument();
    expect(screen.getByText("Agendada")).toBeInTheDocument();
  });

  it("exibe o título da página", () => {
    renderPage();
    expect(screen.getByText("Reuniões")).toBeInTheDocument();
  });

  it("mostra skeletons enquanto carrega", () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes", async () => {
        await new Promise((r) => setTimeout(r, 200));
        return HttpResponse.json(mockReunioesListResponse);
      }),
    );

    const { container } = renderPage();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("exibe mensagem de erro quando a API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes", () => HttpResponse.error()),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/erro ao carregar reuniões/i)).toBeInTheDocument();
    });
  });

  it("busca com o termo correto após digitar no filtro", async () => {
    let capturedSearch: string | null = null;

    server.use(
      http.get("http://localhost:4000/api/reunioes", ({ request }) => {
        const s = new URL(request.url).searchParams.get("search");
        if (s) capturedSearch = s;
        return HttpResponse.json(mockReunioesListResponse);
      }),
    );

    const user = userEvent.setup();
    renderPage();

    await waitFor(() => screen.getByPlaceholderText(/buscar/i));
    await user.type(screen.getByPlaceholderText(/buscar/i), "João");

    await waitFor(() => expect(capturedSearch).toBe("João"), { timeout: 2000 });
  }, 10000);
});
