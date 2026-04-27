import { Module } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";

/**
 * AppModule — módulo raiz da API.
 *
 * Módulos adicionados por fase:
 *   Parte 2 (Dia 2): LoggerModule, PrismaModule, HealthModule
 *   Dia 4:           AuthModule
 *   Dia 5:           LeadsModule
 */
@Module({
  imports: [
    // Logger estruturado (Pino) — deve ser o primeiro módulo
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env["NODE_ENV"] !== "production" ? "debug" : "info",
        // Em dev: logs coloridos e legíveis; em prod: JSON puro para coleta
        transport:
          process.env["NODE_ENV"] !== "production"
            ? {
                target: "pino-pretty",
                options: { colorize: true, singleLine: true },
              }
            : undefined,
        // Loga automaticamente método, rota, status e duração de cada request
        autoLogging: true,
        // Adiciona request-id em todos os logs de um mesmo request
        genReqId: (req) =>
          (req.headers["x-request-id"] as string) ??
          crypto.randomUUID(),
      },
    }),

    // Banco (global — qualquer módulo pode injetar PrismaService)
    PrismaModule,

    // Domínios
    HealthModule,
    AuthModule,

    // Próximos: LeadsModule (Dia 5)
  ],
})
export class AppModule {}
