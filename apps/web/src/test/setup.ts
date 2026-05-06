import "@testing-library/jest-dom";
import { vi } from "vitest";
import { server } from "./msw/server";

// Mock global de next/navigation — testes que precisam de comportamento
// específico podem sobrescrever via vi.mock() local. Esse mock garante
// que componentes que importam useSearchParams/useRouter/etc. não
// quebrem o teste com "X is not defined on the mock".
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

// Recharts uses ResizeObserver via ResponsiveContainer — jsdom doesn't provide it
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Inicia o servidor MSW antes de todos os testes e fecha ao final
// Reseta os handlers customizados após cada teste (volta para os defaults)
beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
