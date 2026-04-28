import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/**
 * Servidor MSW para interceptar fetch nos testes (ambiente Node/jsdom).
 * Iniciado/fechado automaticamente no setup.ts.
 */
export const server = setupServer(...handlers);
