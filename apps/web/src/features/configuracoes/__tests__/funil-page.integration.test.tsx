/**
 * Testes de integração — AdminFunilPage
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminFunilPage from "@/app/(authenticated)/configuracoes/admin/funil/page";

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AdminFunilPage />
    </QueryClientProvider>,
  );
}

describe("AdminFunilPage — integração", () => {
  it("exibe título da seção", () => {
    renderPage();
    expect(screen.getByText("Configuração do Funil")).toBeInTheDocument();
  });

  it("exibe as 3 abas", () => {
    renderPage();
    expect(screen.getByRole("tab", { name: "Status de Lead" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Status de Reunião" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Status de Venda" })).toBeInTheDocument();
  });

  it("carrega e exibe lead statuses na aba padrão", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Novo")).toBeInTheDocument();
    });
    expect(screen.getByText("Qualificado")).toBeInTheDocument();
    expect(screen.getByText("Sem Contato")).toBeInTheDocument();
  });

  it("exibe botão Adicionar", () => {
    renderPage();
    expect(screen.getByRole("button", { name: /adicionar/i })).toBeInTheDocument();
  });
});
