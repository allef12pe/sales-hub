import { Module } from "@nestjs/common";
import { MetricsService } from "./metrics.service";
import { MetricsController } from "./metrics.controller";
import { WeeklyService } from "./weekly.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [MetricsController],
  providers: [MetricsService, WeeklyService],
})
export class MetricsModule {}
