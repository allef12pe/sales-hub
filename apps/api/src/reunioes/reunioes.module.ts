import { Module } from "@nestjs/common";
import { ReunioesController } from "./reunioes.controller";
import { ReunioesService } from "./reunioes.service";
import { ReuniaoRealizadaService } from "./reuniao-realizada.service";

@Module({
  controllers: [ReunioesController],
  providers: [ReunioesService, ReuniaoRealizadaService],
})
export class ReunioesModule {}
