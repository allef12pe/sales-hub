import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

/**
 * PrismaModule — módulo global de acesso ao banco.
 *
 * @Global: qualquer módulo que receber PrismaService no construtor
 * não precisa importar PrismaModule explicitamente — o Nest resolve
 * automaticamente por estar registrado no AppModule.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
