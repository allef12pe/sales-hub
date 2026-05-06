import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import LoginPage from "@/app/auth/login/page";

// Supabase OAuth não existe em jsdom — stub necessário
vi.mock("@/shared/lib/supabase", () => ({
  supabase: {
    auth: {
      signInWithOAuth: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/auth/login",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

describe("LoginPage", () => {
  it("renderiza sem crash (sem loop de redirect)", () => {
    // Este teste garante que a página de login não lança erros durante SSR/mount.
    // Historicamente falhou devido a contracts index.ts com extensões .js
    // incompatíveis com webpack (transpilePackages). Ref: fix em packages/contracts/src/index.ts
    expect(() => render(<LoginPage />)).not.toThrow();
  });

  it("exibe título Sales Hub", () => {
    render(<LoginPage />);
    expect(screen.getByText("Sales Hub")).toBeInTheDocument();
  });

  it("exibe botão de login com Google", () => {
    render(<LoginPage />);
    expect(
      screen.getByRole("button", { name: /entrar com google/i }),
    ).toBeInTheDocument();
  });

  it("exibe subtítulo correto", () => {
    render(<LoginPage />);
    expect(screen.getByText(/plataforma comercial interna/i)).toBeInTheDocument();
  });

  it("exibe mensagem de boas-vindas", () => {
    render(<LoginPage />);
    expect(screen.getByText("Bem-vindo")).toBeInTheDocument();
  });

  it("não redireciona para /auth/login em loop (rota pública deve ser acessível)", () => {
    // Garante que o componente renderiza com conteúdo visível —
    // se houvesse loop, o DOM estaria vazio ou o test timeout
    render(<LoginPage />);
    const button = screen.getByRole("button", { name: /entrar com google/i });
    expect(button).toBeVisible();
  });
});
