import type { OnModuleInit, OnModuleDestroy} from "@nestjs/common";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

/**
 * PrismaService — wrapper injetável do PrismaClient.
 *
 * Marcado como @Global via PrismaModule, portanto qualquer módulo
 * pode receber PrismaService no construtor sem reimportar PrismaModule.
 *
 * Ciclo de vida:
 *   onModuleInit    → abre conexão com o banco
 *   onModuleDestroy → fecha conexão ao desligar o app (graceful shutdown)
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: "event", level: "query" },
        { emit: "stdout", level: "error" },
        { emit: "stdout", level: "warn" },
      ],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log("Prisma conectado ao banco");
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log("Prisma desconectado");
  }
}
