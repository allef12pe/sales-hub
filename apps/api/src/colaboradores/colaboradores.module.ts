import { Module } from "@nestjs/common";
import { ColaboradoresService } from "./colaboradores.service";
import { ColaboradoresController } from "./colaboradores.controller";
import { PrismaModule } from "../prisma/prisma.module";
import { NutshellModule } from "../nutshell/nutshell.module";

@Module({
  imports: [PrismaModule, NutshellModule],
  controllers: [ColaboradoresController],
  providers: [ColaboradoresService],
  exports: [ColaboradoresService],
})
export class ColaboradoresModule {}
