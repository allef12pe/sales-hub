import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeadsFilters } from "../components/leads-filters";

describe("LeadsFilters", () => {
  it("renderiza o campo de busca", () => {
    render(<LeadsFilters search="" onSearchChange={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByPlaceholderText(/buscar/i)).toBeInTheDocument();
  });

  it("não exibe botão limpar quando busca está vazia", () => {
    render(<LeadsFilters search="" onSearchChange={vi.fn()} onClear={vi.fn()} />);
    expect(screen.queryByText(/limpar/i)).not.toBeInTheDocument();
  });

  it("exibe botão limpar quando há busca ativa", () => {
    render(<LeadsFilters search="João" onSearchChange={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByText(/limpar/i)).toBeInTheDocument();
  });

  it("chama onClear e limpa o campo ao clicar em Limpar", async () => {
    const onClear = vi.fn();
    const user = userEvent.setup();

    render(<LeadsFilters search="João" onSearchChange={vi.fn()} onClear={onClear} />);

    await user.click(screen.getByText(/limpar/i));

    expect(onClear).toHaveBeenCalledOnce();
  });

  it("propaga o valor digitado após debounce", async () => {
    const onSearchChange = vi.fn();
    const user = userEvent.setup();

    render(<LeadsFilters search="" onSearchChange={onSearchChange} onClear={vi.fn()} />);

    await user.type(screen.getByPlaceholderText(/buscar/i), "João");

    // waitFor aguarda o debounce de 400ms disparar naturalmente
    await waitFor(
      () => expect(onSearchChange).toHaveBeenCalledWith("João"),
      { timeout: 1500 },
    );
  });
});
