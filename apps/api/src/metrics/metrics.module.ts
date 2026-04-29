import { Module } from "@nestjs/common";
import { MetricsService } from "./metrics.service";
import { MetricsController } from "./metrics.controller";
import { WeeklyService } from "./weekly.service";
import { FunilService } from "./funil.service";
import { LeadsDashboardService } from "./leads-dashboard.service";
import { AtendimentoDashboardService } from "./atendimento-dashboard.service";
import { CustosDashboardService } from "./custos-dashboard.service";
import { MetaAdsService } from "../meta-ads/meta-ads.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [MetricsController],
  providers: [
    MetricsService,
    WeeklyService,
    FunilService,
    LeadsDashboardService,
    AtendimentoDashboardService,
    CustosDashboardService,
    MetaAdsService,
  ],
})
export class MetricsModule {}
