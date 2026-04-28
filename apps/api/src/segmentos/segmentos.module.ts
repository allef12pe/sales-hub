import { Module } from "@nestjs/common";
import { SegmentosService } from "./segmentos.service";
import { SegmentosController } from "./segmentos.controller";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  providers: [SegmentosService],
  controllers: [SegmentosController],
})
export class SegmentosModule {}
