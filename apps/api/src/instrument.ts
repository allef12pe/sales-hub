/**
 * instrument.ts — inicialização do Sentry.
 *
 * DEVE ser o primeiro import do main.ts para capturar erros
 * em qualquer módulo, incluindo o bootstrap do Nest.
 *
 * Só inicializa se SENTRY_DSN estiver definido — safe em dev local.
 */
import * as Sentry from "@sentry/node";

const dsn = process.env["SENTRY_DSN"];

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env["NODE_ENV"] ?? "development",
    // Captura 10% das transações em produção para rastreamento de performance
    tracesSampleRate: process.env["NODE_ENV"] === "production" ? 0.1 : 1.0,
  });
}
