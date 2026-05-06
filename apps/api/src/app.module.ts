import { Module } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { LeadsModule } from "./leads/leads.module";
import { ReunioesModule } from "./reunioes/reunioes.module";
import { VendasModule } from "./vendas/vendas.module";
import { UsuariosModule } from "./usuarios/usuarios.module";
import { MetricsModule } from "./metrics/metrics.module";
import { PermissoesModule } from "./permissoes/permissoes.module";
import { FunilModule } from "./funil/funil.module";
import { SegmentosModule } from "./segmentos/segmentos.module";
import { MetaAdsModule } from "./meta-ads/meta-ads.module";
import { NutshellModule } from "./nutshell/nutshell.module";
import { MetasModule } from "./metas/metas.module";
import { ColaboradoresModule } from "./colaboradores/colaboradores.module";
import { TimesModule } from "./times/times.module";
import { FeriadosModule } from "./feriados/feriados.module";

/**
 * AppModule — módulo raiz da API.
 *
 * Módulos adicionados por fase:
 *   Parte 2 (Dia 2): LoggerModule, PrismaModule, HealthModule
 *   Dia 4:           AuthModule
 *   Dia 5:           LeadsModule
 *   Dia 6:           ReunioesModule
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
    LeadsModule,
    ReunioesModule,
    VendasModule,
    UsuariosModule,
    MetricsModule,
    PermissoesModule,
    FunilModule,
    SegmentosModule,
    MetaAdsModule,
    NutshellModule,
    MetasModule,
    ColaboradoresModule,
    TimesModule,
    FeriadosModule,
  ],
})
export class AppModule {}
