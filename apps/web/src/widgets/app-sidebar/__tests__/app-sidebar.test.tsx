/**
 * Testes unitários — AppSidebar (Icon Rail)
 *
 * Mocks: next/navigation, use-auth, use-logout
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AuthUser } from "@/features/auth/store";
import { AppSidebar } from "../index";

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPathname = vi.fn(() => "/leads");
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => mockPathname(),
  useRouter: () => ({ push: mockPush }),
}));

const mockLogout = vi.fn();
vi.mock("@/features/auth/hooks/use-logout", () => ({
  useLogout: () => ({ logout: mockLogout }),
}));

const mockUser: AuthUser = {
  id: "42",
  name: "João Vendedor",
  email: "joao@empresa.com",
  avatarUrl: null,
  role: "sdr",
};

type UseAuthReturn = { user: AuthUser | null; isLoading: boolean; isAuthenticated: boolean };
const mockUseAuth = vi.fn((): UseAuthReturn => ({ user: mockUser, isLoading: false, isAuthenticated: true }));
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => mockUseAuth(),
}));

// ─── Testes ───────────────────────────────────────────────────────────────────

describe("AppSidebar (Icon Rail)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname.mockReturnValue("/leads");
    mockUseAuth.mockReturnValue({ user: mockUser, isLoading: false, isAuthenticated: true });
  });

  it("renderiza o logo da aplicação", () => {
    render(<AppSidebar />);
    const logo = screen.getByRole("img", { name: "12P" });
    expect(logo).toBeInTheDocument();
  });

  it("renderiza todos os botões de navegação via aria-label", () => {
    render(<AppSidebar />);
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reuniões" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Leads" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vendas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Configurações" })).toBeInTheDocument();
  });

  it("navega para /leads ao clicar no botão Leads", async () => {
    const user = userEvent.setup();
    render(<AppSidebar />);

    await user.click(screen.getByRole("button", { name: "Leads" }));
    expect(mockPush).toHaveBeenCalledWith("/leads");
  });

  it("navega para /reunioes ao clicar no botão Reuniões", async () => {
    const user = userEvent.setup();
    render(<AppSidebar />);

    await user.click(screen.getByRole("button", { name: "Reuniões" }));
    expect(mockPush).toHaveBeenCalledWith("/reunioes");
  });

  it("marca Leads como ativo quando pathname é /leads", () => {
    mockPathname.mockReturnValue("/leads");
    render(<AppSidebar />);

    const leadsBtn = screen.getByRole("button", { name: "Leads" });
    // item ativo recebe bg-sidebar-accent (classe inspecionável)
    expect(leadsBtn.className).toMatch(/bg-sidebar-accent/);
  });

  it("marca Leads como ativo para rotas filhas (/leads/42)", () => {
    mockPathname.mockReturnValue("/leads/42");
    render(<AppSidebar />);

    const leadsBtn = screen.getByRole("button", { name: "Leads" });
    expect(leadsBtn.className).toMatch(/bg-sidebar-accent/);
  });

  it("abre popover e chama logout ao clicar em Sair", async () => {
    const user = userEvent.setup();
    render(<AppSidebar />);

    // Abre o popover do usuário
    await user.click(screen.getByRole("button", { name: "Conta" }));
    // Clica em Sair
    const sairBtn = await screen.findByRole("button", { name: /sair/i });
    await user.click(sairBtn);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("renderiza botão de menu mobile", () => {
    render(<AppSidebar />);
    expect(screen.getByRole("button", { name: "Abrir menu" })).toBeInTheDocument();
  });

  it("exibe o painel secundário de Configurações quando pathname começa com /configuracoes", () => {
    mockPathname.mockReturnValue("/configuracoes/perfil");
    const { container } = render(<AppSidebar />);

    // O painel secundário é montado no DOM (mesmo colapsado em w-10)
    // Verificamos pelo botão de toggle (PanelLeft/PanelLeftClose) que está sempre visível
    const desktopSidebar = container.querySelector(".hidden.md\\:flex");
    expect(desktopSidebar?.children.length).toBeGreaterThan(1); // IconRail + SecondaryPanel
  });

  it("exibe painel secundário Comercial quando pathname começa com /comercial", () => {
    mockPathname.mockReturnValue("/comercial/prevendas/gerencial/leads");
    const { container } = render(<AppSidebar />);

    const desktopSidebar = container.querySelector(".hidden.md\\:flex");
    expect(desktopSidebar?.children.length).toBeGreaterThan(1); // IconRail + SecondaryPanel
  });

  it("não exibe painel secundário em rotas normais (/leads)", () => {
    mockPathname.mockReturnValue("/leads");
    const { container } = render(<AppSidebar />);

    const desktopSidebar = container.querySelector(".hidden.md\\:flex");
    // Apenas o IconRail (1 filho)
    expect(desktopSidebar?.children.length).toBe(1);
  });
});
