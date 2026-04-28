import "@testing-library/jest-dom";
import { server } from "./msw/server";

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
