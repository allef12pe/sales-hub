/**
 * Regressão — ParentItem (sidebar Comercial) deve navegar
 *
 * Bug original: clicar em "Pré-Vendas" ou "Closers" só togglava o submenu
 * porque ParentItem usava `onNavigate` que nunca era passado pelo
 * SecondaryPanel. Corrigido separando Link (navega) + chevron (toggle).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AuthUser } from "@/features/auth/store";
import { AppSidebar } from "../index";

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPathname = vi.fn(() => "/comercial/funil");
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => mockPathname(),
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/features/auth/hooks/use-logout", () => ({
  useLogout: () => ({ logout: vi.fn() }),
}));

const mockUser: AuthUser = {
  id: "1",
  name: "User",
  email: "u@e.com",
  avatarUrl: null,
  role: "admin",
};

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ user: mockUser, isLoading: false, isAuthenticated: true }),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getParentLink(label: string): HTMLAnchorElement {
  // Pega o primeiro <a> com esse texto dentro do painel desktop
  const links = screen.getAllByRole("link", { name: label });
  return links[0] as HTMLAnchorElement;
}

/**
 * SecondaryPanel é "hover" por padrão — só expande quando mouse entra
 * no wrapper desktop. Dispara mouseenter para forçar expansão no teste.
 */
function expandSidebar(container: HTMLElement) {
  const wrapper = container.querySelector(".hidden.md\\:flex") as HTMLElement;
  fireEvent.mouseEnter(wrapper);
}

// ─── Testes ───────────────────────────────────────────────────────────────────

describe("Sidebar Comercial — ParentItem navegação", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname.mockReturnValue("/comercial/funil");
  });

  it("renderiza link Pré-Vendas apontando para /comercial/prevendas/gerencial", () => {
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    const link = getParentLink("Pré-Vendas");
    expect(link).toBeInTheDocument();
    expect(link.getAttribute("href")).toBe("/comercial/prevendas/gerencial");
  });

  it("renderiza link Closers apontando para /comercial/closer/gerencial", () => {
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    const link = getParentLink("Closers");
    expect(link).toBeInTheDocument();
    expect(link.getAttribute("href")).toBe("/comercial/closer/gerencial");
  });

  it("chevron de Pré-Vendas é botão separado do link (toggle não navega)", async () => {
    const user = userEvent.setup();
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    const chevron = screen.getByRole("button", { name: /Expandir Pré-Vendas|Recolher Pré-Vendas/ });
    await user.click(chevron);

    // Chevron não dispara router.push (Link só ativa em click no <a>)
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("submenu Pré-Vendas abre automaticamente quando rota ativa", () => {
    mockPathname.mockReturnValue("/comercial/prevendas/gerencial/leads");
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    expect(screen.getByRole("link", { name: "Métricas de Leads" })).toBeInTheDocument();
  });

  it("submenu Closers abre automaticamente quando rota ativa", () => {
    mockPathname.mockReturnValue("/comercial/closer/gerencial/oportunidades");
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    expect(screen.getByRole("link", { name: "Métricas de Oportunidades" })).toBeInTheDocument();
  });

  it("link Individual de Pré-Vendas aponta para /comercial/prevendas/individual", () => {
    mockPathname.mockReturnValue("/comercial/prevendas/gerencial");
    const { container } = render(<AppSidebar />);
    expandSidebar(container);

    const link = screen.getByRole("link", { name: "Individual" });
    expect(link.getAttribute("href")).toBe("/comercial/prevendas/individual");
  });
});
