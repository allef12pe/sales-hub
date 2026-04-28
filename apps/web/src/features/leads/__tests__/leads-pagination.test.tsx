import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeadsPagination } from "../components/leads-pagination";

const defaultProps = {
  page: 1,
  totalPages: 5,
  total: 120,
  pageSize: 25,
  onPageChange: vi.fn(),
};

describe("LeadsPagination", () => {
  it("exibe o contador de resultados correto", () => {
    render(<LeadsPagination {...defaultProps} />);
    expect(screen.getByText(/1–25 de 120 leads/)).toBeInTheDocument();
  });

  it("exibe a página atual e total de páginas", () => {
    render(<LeadsPagination {...defaultProps} />);
    expect(screen.getByText("1 / 5")).toBeInTheDocument();
  });

  it("desabilita botão Anterior na primeira página", () => {
    render(<LeadsPagination {...defaultProps} page={1} />);
    expect(screen.getByRole("button", { name: /anterior/i })).toBeDisabled();
  });

  it("desabilita botão Próxima na última página", () => {
    render(<LeadsPagination {...defaultProps} page={5} />);
    expect(screen.getByRole("button", { name: /próxima/i })).toBeDisabled();
  });

  it("chama onPageChange com página anterior ao clicar em Anterior", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();

    render(<LeadsPagination {...defaultProps} page={3} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: /anterior/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("chama onPageChange com próxima página ao clicar em Próxima", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();

    render(<LeadsPagination {...defaultProps} page={3} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: /próxima/i }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("exibe 'Nenhum resultado' quando total é zero", () => {
    render(<LeadsPagination {...defaultProps} total={0} totalPages={0} />);
    expect(screen.getByText("Nenhum resultado")).toBeInTheDocument();
  });
});
