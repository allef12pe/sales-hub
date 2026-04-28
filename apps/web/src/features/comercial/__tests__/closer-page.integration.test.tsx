/**
 * Teste de integração — Closer Individual
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import CloserIndividualListPage from "@/app/(authenticated)/comercial/closer/individual/page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <CloserIndividualListPage />
    </QueryClientProvider>,
  );
}

describe("CloserIndividualListPage — integração", () => {
  it("exibe lista de closers", async () => {
    renderPage();
    // mockUsuariosResponse retorna SDR Ana e SDR Bob (funcao=Closer na query)
    await waitFor(() => {
      expect(screen.getByText("SDR Ana")).toBeInTheDocument();
    });
    expect(screen.getByText("SDR Bob")).toBeInTheDocument();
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
