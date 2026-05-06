/**
 * Testes de integração — Reunião Realizada pages
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import ReuniaoRealizadaPage from "@/app/(authenticated)/reuniao-realizada/page";
import ReuniaoRealizadaHistoryPage from "@/app/(authenticated)/reuniao-realizada/history/page";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: "1" }),
  useRouter: () => ({ back: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

function wrap(Page: React.FC) {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <Page />
    </QueryClientProvider>,
  );
}

// ─── Página de registro ───────────────────────────────────────────────────────

describe("ReuniaoRealizadaPage — integração", () => {
  it("renderiza título e instrução", async () => {
    wrap(ReuniaoRealizadaPage);
    await waitFor(() => {
      expect(screen.getByText(/registrar reunião realizada/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText(/selecione uma reunião/i).length).toBeGreaterThanOrEqual(1);
  });

  it("exibe busca e lista de pendentes quando há dados", async () => {
    wrap(ReuniaoRealizadaPage);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/buscar por lead/i)).toBeInTheDocument();
    });
  });
});

// ─── Página de histórico ─────────────────────────────────────────────────────

describe("ReuniaoRealizadaHistoryPage — integração", () => {
  it("exibe título do histórico", async () => {
    wrap(ReuniaoRealizadaHistoryPage);
    await waitFor(() => {
      expect(screen.getByText(/histórico de reuniões realizadas/i)).toBeInTheDocument();
    });
  });

  it("exibe cards quando há reuniões RR", async () => {
    wrap(ReuniaoRealizadaHistoryPage);
    await waitFor(() => {
      // mockReunioesListResponse retorna 1 reunião — card aparece
      expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
    });
  });
});
