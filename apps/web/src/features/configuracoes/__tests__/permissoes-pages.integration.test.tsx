/**
 * Testes de integração — páginas de Permissões
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import PermissoesLeadsPage from "@/app/(authenticated)/configuracoes/permissoes/leads/page";
import PermissoesReunioesPage from "@/app/(authenticated)/configuracoes/permissoes/reunioes/page";
import PermissoesVendasPage from "@/app/(authenticated)/configuracoes/permissoes/vendas/page";

function wrap(Page: React.FC) {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <Page />
    </QueryClientProvider>,
  );
}

// ─── Leads ────────────────────────────────────────────────────────────────────

describe("PermissoesLeadsPage — integração", () => {
  it("exibe título da seção", () => {
    wrap(PermissoesLeadsPage);
    expect(screen.getByText("Permissões de Leads")).toBeInTheDocument();
  });

  it("exibe os 4 cards de permissão", () => {
    wrap(PermissoesLeadsPage);
    expect(screen.getByText("Permitir usuários criarem leads")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários atualizarem leads")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários deletarem leads")).toBeInTheDocument();
    expect(screen.getByText("Quais leads os usuários poderão ver")).toBeInTheDocument();
  });
});

// ─── Reuniões ─────────────────────────────────────────────────────────────────

describe("PermissoesReunioesPage — integração", () => {
  it("exibe título da seção", () => {
    wrap(PermissoesReunioesPage);
    expect(screen.getByText("Permissões de Reuniões")).toBeInTheDocument();
  });

  it("exibe os 4 cards de permissão", () => {
    wrap(PermissoesReunioesPage);
    expect(screen.getByText("Permitir usuários agendarem reuniões")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários editarem reuniões")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários cancelarem reuniões")).toBeInTheDocument();
    expect(screen.getByText("Quais reuniões os usuários poderão ver")).toBeInTheDocument();
  });
});

// ─── Vendas ───────────────────────────────────────────────────────────────────

describe("PermissoesVendasPage — integração", () => {
  it("exibe título da seção", () => {
    wrap(PermissoesVendasPage);
    expect(screen.getByText("Permissões de Vendas")).toBeInTheDocument();
  });

  it("exibe os 4 cards de permissão", () => {
    wrap(PermissoesVendasPage);
    expect(screen.getByText("Permitir usuários registrarem vendas")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários editarem vendas")).toBeInTheDocument();
    expect(screen.getByText("Permitir usuários removerem vendas")).toBeInTheDocument();
    expect(screen.getByText("Quais vendas os usuários poderão ver")).toBeInTheDocument();
  });
});
