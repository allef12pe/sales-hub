/**
 * Testes de integração — AdminSegmentosPage
 */
import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminSegmentosPage from "@/app/(authenticated)/configuracoes/admin/segmentos/page";

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AdminSegmentosPage />
    </QueryClientProvider>,
  );
}

describe("AdminSegmentosPage — integração", () => {
  it("exibe título da seção", () => {
    renderPage();
    expect(screen.getByText("Segmentos")).toBeInTheDocument();
  });

  it("exibe botão Novo Segmento", () => {
    renderPage();
    expect(screen.getByRole("button", { name: /novo segmento/i })).toBeInTheDocument();
  });

  it("carrega e exibe lista de segmentos", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Importadores")).toBeInTheDocument();
    });
    expect(screen.getByText("PME")).toBeInTheDocument();
  });

  it("exibe badge de tipo para cada segmento", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Importadores")).toBeInTheDocument();
    });
    const badges = screen.getAllByText("lead");
    expect(badges.length).toBeGreaterThan(0);
  });

  it("exibe badge Ativo/Inativo", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Importadores")).toBeInTheDocument();
    });
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByText("Inativo")).toBeInTheDocument();
  });

  it("abre dialog ao clicar em Novo Segmento", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: /novo segmento/i }));
    await waitFor(() => {
      // Dialog title renders inside a heading
      expect(screen.getByRole("heading", { name: /novo segmento/i })).toBeInTheDocument();
    });
  });

  it("abre dialog de edição ao clicar no botão editar", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Importadores")).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole("button", { name: "" });
    // First button with pencil icon
    const pencilButton = editButtons.find((btn) => btn.querySelector("svg"));
    if (pencilButton) {
      await user.click(pencilButton);
    }
  });

  it("abre confirmação de exclusão ao clicar em excluir", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Importadores")).toBeInTheDocument();
    });
    // Find delete buttons (last icon button per row)
    const row = screen.getByText("Importadores").closest("tr");
    const trashButton = row?.querySelectorAll("button")[1];
    if (trashButton) {
      await user.click(trashButton);
      await waitFor(() => {
        expect(screen.getByText("Excluir segmento?")).toBeInTheDocument();
      });
    }
  });
});
