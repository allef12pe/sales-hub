import { Module } from "@nestjs/common";

/**
 * AppModule — módulo raiz da API.
 *
 * Convenção de registro de módulos:
 *   imports: [PrismaModule, AuthModule, LeadsModule, ...]
 *
 * Módulos adicionados por fase:
 *   Parte 2 (Dia 2): HealthModule, PrismaModule
 *   Dia 4:           AuthModule
 *   Dia 5:           LeadsModule
 */
@Module({
  imports: [
    // módulos entram aqui conforme são criados
  ],
})
export class AppModule {}
