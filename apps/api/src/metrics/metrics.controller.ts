import { Controller, Get, Param, Query, UseGuards, BadRequestException } from "@nestjs/common";
import { MetricsQuerySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { MetricsService } from "./metrics.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { WeeklyService } from "./weekly.service";

@UseGuards(JwtAuthGuard)
@Controller("metrics")
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly weeklyService: WeeklyService,
  ) {}

  @Get("leads")
  leadsMetrics(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.leadsMetrics(parsed.success ? parsed.data : {});
  }

  @Get("atendimento")
  atendimento(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.atendimento(parsed.success ? parsed.data : {});
  }

  @Get("prevendas")
  preVendas(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.preVendasGerencial(parsed.success ? parsed.data : {});
  }

  @Get("prevendas/weekly")
  preVendasWeekly(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.weeklyService.preVendasWeekly(parsed.success ? parsed.data : {});
  }

  @Get("prevendas/individual/:userId")
  sdrIndividual(
    @Param("userId") userId: string,
    @Query() raw: Record<string, string>,
  ) {
    if (!/^\d+$/.test(userId)) {
      throw new BadRequestException("userId inválido");
    }
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.sdrIndividual(userId, parsed.success ? parsed.data : {});
  }

  @Get("closer/gerencial")
  closerGerencial(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.closerGerencial(parsed.success ? parsed.data : {});
  }

  @Get("closer/weekly")
  closerWeekly(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.weeklyService.closerWeekly(parsed.success ? parsed.data : {});
  }

  @Get("closer/individual/:userId")
  closerIndividual(
    @Param("userId") userId: string,
    @Query() raw: Record<string, string>,
  ) {
    if (!/^\d+$/.test(userId)) {
      throw new BadRequestException("userId inválido");
    }
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.closerIndividual(userId, parsed.success ? parsed.data : {});
  }
}
