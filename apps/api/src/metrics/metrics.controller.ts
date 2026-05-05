import { Controller, Get, Param, Query, UseGuards, BadRequestException } from "@nestjs/common";
import { MetricsQuerySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { MetricsService } from "./metrics.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { WeeklyService } from "./weekly.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { FunilService } from "./funil.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { LeadsDashboardService } from "./leads-dashboard.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { AtendimentoDashboardService } from "./atendimento-dashboard.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { CustosDashboardService } from "./custos-dashboard.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { WeeklySdrService } from "./weekly-sdr.service";

@UseGuards(JwtAuthGuard)
@Controller("metrics")
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly weeklyService: WeeklyService,
    private readonly funilService: FunilService,
    private readonly leadsDashboardService: LeadsDashboardService,
    private readonly atendimentoDashboardService: AtendimentoDashboardService,
    private readonly custosDashboardService: CustosDashboardService,
    private readonly weeklySdrService: WeeklySdrService,
  ) {}

  // ── Funil Comercial ──────────────────────────────────────────────────────

  @Get("funil/dashboard")
  funilDashboard(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.funilService.dashboard(parsed.success ? parsed.data : {});
  }

  @Get("funil/leads-by-campaign")
  funilLeadsByCampaign(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.funilService.leadsByCampaign(parsed.success ? parsed.data : {});
  }

  // ── Leads Dashboard (classificação MQL) ─────────────────────────────────

  @Get("leads/dashboard")
  leadsDashboard(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    const campaign = raw["campaign"] as string | undefined;
    const source = raw["source"] as string | undefined;
    return this.leadsDashboardService.dashboard(
      parsed.success ? parsed.data : {},
      campaign,
      source,
    );
  }

  @Get("leads/filters")
  leadsFilters() {
    return this.leadsDashboardService.filters();
  }

  @Get("leads")
  leadsMetrics(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    return this.metricsService.leadsMetrics(parsed.success ? parsed.data : {});
  }

  // ── Atendimento Dashboard completo ──────────────────────────────────────

  @Get("atendimento/dashboard")
  atendimentoDashboard(@Query() raw: Record<string, string>) {
    const parsed = MetricsQuerySchema.safeParse(raw);
    const sdrIdRaw = raw["sdrId"];
    const sdrId = sdrIdRaw ? parseInt(sdrIdRaw, 10) : undefined;
    return this.atendimentoDashboardService.dashboard(
      parsed.success ? parsed.data : {},
      Number.isFinite(sdrId) ? sdrId : undefined,
    );
  }

  @Get("atendimento/sdrs")
  atendimentoSdrs() {
    return this.atendimentoDashboardService.sdrs();
  }

  // ── Custos Dashboard (Meta Ads + Analytics) ─────────────────────────────

  @Get("custos/dashboard")
  custosDashboard(@Query() raw: Record<string, string>) {
    const campaign = raw["campaign"] as string | undefined;
    const adset = raw["adset"] as string | undefined;
    const ad = raw["ad"] as string | undefined;
    const gran = raw["granularity"] as string | undefined;
    const validGran = gran === "week" || gran === "month" ? gran : "day";
    return this.custosDashboardService.dashboard(
      raw["startDate"],
      raw["endDate"],
      campaign,
      adset,
      ad,
      validGran,
    );
  }

  @Get("custos/filters")
  custosFilters(@Query() raw: Record<string, string>) {
    return this.custosDashboardService.filters(raw["startDate"], raw["endDate"]);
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

  @Get("prevendas/weekly-sdr")
  weeklySdr(@Query() raw: Record<string, string>) {
    const weekStart = raw["weekStart"] ?? "";
    const weekEnd = raw["weekEnd"] ?? "";
    const sdrIdsRaw = raw["sdrIds"] ?? "";
    const sdrIds = sdrIdsRaw
      ? sdrIdsRaw
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      : undefined;
    return this.weeklySdrService.weeklyMetrics(weekStart, weekEnd, sdrIds);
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
