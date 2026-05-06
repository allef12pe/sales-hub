/**
 * Teste de integração — ReuniaoDetailPage
 *
 * Renderiza a página de detalhe com MSW interceptando o fetch.
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { QueryClientProvider } from "@tanstack/react-query";
import ReuniaoDetailPage from "@/app/(authenticated)/reunioes/[id]/page";
import { createTestQueryClient } from "@/test/render-with-query";
import { server } from "@/test/msw/server";
import { mockReuniaoDetail } from "@/test/msw/handlers";

// ── Mocks de hooks e router ────────────────────────────────────────────────

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: "1" }),
  useRouter: () => ({ back: vi.fn() }),
}));

// ── Render helper ──────────────────────────────────────────────────────────

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <ReuniaoDetailPage />
    </QueryClientProvider>,
  );
}

describe("ReuniaoDetailPage — integração", () => {
  it("exibe skeleton enquanto carrega", () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes/:id", async () => {
        await new Promise((r) => setTimeout(r, 200));
        return HttpResponse.json(mockReuniaoDetail);
      }),
    );

    const { container } = renderPage();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("exibe os dados da reunião quando carregados", async () => {
    renderPage();

    // leadNome aparece no h1 e na sidebar — usa getAllByText
    await waitFor(() => {
      expect(screen.getAllByText("João Empresário").length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getByText("joao@empresa.com")).toBeInTheDocument();
    expect(screen.getByText("Closer Costa")).toBeInTheDocument();
    expect(screen.getByText("SDR Silva")).toBeInTheDocument();
  });

  it("exibe badge de status correto", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Agendada")).toBeInTheDocument();
    });
  });

  it("exibe mensagem de erro quando a API falha", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes/:id", () =>
        HttpResponse.error(),
      ),
    );

    renderPage();

    await waitFor(() => {
      expect(
        screen.getByText(/erro ao carregar reunião/i),
      ).toBeInTheDocument();
    });
  });

  it("exibe botão de voltar para reuniões", () => {
    renderPage();
    expect(screen.getByText("Reuniões")).toBeInTheDocument();
  });
});
