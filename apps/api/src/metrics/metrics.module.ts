import { Module } from "@nestjs/common";
import { MetricsService } from "./metrics.service";
import { MetricsController } from "./metrics.controller";
import { WeeklyService } from "./weekly.service";
import { FunilService } from "./funil.service";
import { LeadsDashboardService } from "./leads-dashboard.service";
import { AtendimentoDashboardService } from "./atendimento-dashboard.service";
import { CustosDashboardService } from "./custos-dashboard.service";
import { WeeklySdrService } from "./weekly-sdr.service";
import { MetaAdsService } from "../meta-ads/meta-ads.service";
import { PrismaModule } from "../prisma/prisma.module";
import { NutshellModule } from "../nutshell/nutshell.module";

@Module({
  imports: [PrismaModule, NutshellModule],
  controllers: [MetricsController],
  providers: [
    MetricsService,
    WeeklyService,
    FunilService,
    LeadsDashboardService,
    AtendimentoDashboardService,
    CustosDashboardService,
    WeeklySdrService,
    MetaAdsService,
  ],
})
export class MetricsModule {}
