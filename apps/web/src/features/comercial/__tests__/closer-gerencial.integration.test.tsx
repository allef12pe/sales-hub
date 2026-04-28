/**
 * Teste de integração — Closer Gerencial
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import CloserGerencialPage from "@/app/(authenticated)/comercial/closer/gerencial/oportunidades/page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <CloserGerencialPage />
    </QueryClientProvider>,
  );
}

describe("CloserGerencialPage — integração", () => {
  it("exibe KPIs de totalRR e totalWon", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("14")).toBeInTheDocument(); // totalRR
    });
    expect(screen.getByText("5")).toBeInTheDocument(); // totalWon
  });

  it("exibe tabela com closers", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Closer Costa")).toBeInTheDocument();
    });
    expect(screen.getByText("Closer Lima")).toBeInTheDocument();
  });

  it("links apontam para /comercial/closer/individual/:id", async () => {
    renderPage();
    await waitFor(() => {
      const links = screen.getAllByRole("link");
      const closerLinks = links.filter((l) =>
        l.getAttribute("href")?.startsWith("/comercial/closer/individual/"),
      );
      expect(closerLinks.length).toBeGreaterThan(0);
    });
  });
});
