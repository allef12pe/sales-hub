import { z } from "zod";

// ─── Ponto de série temporal ───────────────────────────────────────────────

const DataPointSchema = z.object({
  data: z.string(),   // "YYYY-MM-DD"
  ra: z.number(),
  rr: z.number(),
  noShow: z.number(),
});

// ─── Linha por SDR ────────────────────────────────────────────────────────

const SdrRowSchema = z.object({
  sdrId: z.string(),
  sdrNome: z.string().nullable(),
  ra: z.number(),
  rr: z.number(),
  noShow: z.number(),
  taxaRR: z.number(),     // %
  taxaNoShow: z.number(), // %
});

// ─── Pré-Vendas Gerencial ─────────────────────────────────────────────────

export const PreVendasMetricsSchema = z.object({
  totalRA: z.number(),
  totalRR: z.number(),
  totalNoShow: z.number(),
  taxaRR: z.number(),
  taxaNoShow: z.number(),
  porDia: z.array(DataPointSchema),
  porSdr: z.array(SdrRowSchema),
});

export type PreVendasMetrics = z.infer<typeof PreVendasMetricsSchema>;

// ─── SDR Individual ───────────────────────────────────────────────────────

const PeriodoStatsSchema = z.object({
  ra: z.number(),
  rr: z.number(),
  noShow: z.number(),
  taxaRR: z.number(),
  taxaNoShow: z.number(),
});

const MesHistoricoSchema = z.object({
  mes: z.string(),   // "YYYY-MM"
  ra: z.number(),
  rr: z.number(),
  noShow: z.number(),
});

export const SdrIndividualMetricsSchema = z.object({
  usuario: z.object({
    id: z.string(),
    nome: z.string().nullable(),
    email: z.string().nullable(),
    fotoUrl: z.string().nullable(),
  }),
  mesAtual: PeriodoStatsSchema,
  periodo: PeriodoStatsSchema,
  historicoMensal: z.array(MesHistoricoSchema),
});

export type SdrIndividualMetrics = z.infer<typeof SdrIndividualMetricsSchema>;

// ─── Closer Individual ───────────────────────────────────────────────────

const CloserPeriodoSchema = z.object({
  rr: z.number(),
  won: z.number(),
  valorTotal: z.string(),   // Decimal como string
  taxaWon: z.number(),      // %
});

const CloserMesSchema = z.object({
  mes: z.string(),
  rr: z.number(),
  won: z.number(),
  valorTotal: z.string(),
});

export const CloserIndividualMetricsSchema = z.object({
  usuario: z.object({
    id: z.string(),
    nome: z.string().nullable(),
    email: z.string().nullable(),
    fotoUrl: z.string().nullable(),
  }),
  mesAtual: CloserPeriodoSchema,
  periodo: CloserPeriodoSchema,
  historicoMensal: z.array(CloserMesSchema),
});

export type CloserIndividualMetrics = z.infer<typeof CloserIndividualMetricsSchema>;

// ─── Leads Metrics ────────────────────────────────────────────────────────

export const LeadsMetricsSchema = z.object({
  totalPeriodo: z.number(),
  porEtapa: z.array(z.object({
    etapaId: z.string(),
    etapaNome: z.string().nullable(),
    count: z.number(),
  })),
  topCampaigns: z.array(z.object({
    campaign: z.string().nullable(),
    count: z.number(),
  })),
  porFaturamento: z.array(z.object({
    faturamento: z.string().nullable(),
    count: z.number(),
  })),
});

export type LeadsMetrics = z.infer<typeof LeadsMetricsSchema>;

// ─── Atendimento Metrics ─────────────────────────────────────────────────

export const AtendimentoMetricsSchema = z.object({
  leadsTotal: z.number(),
  raTotal: z.number(),
  rrTotal: z.number(),
  noshowTotal: z.number(),
  wonTotal: z.number(),
  taxaRA: z.number(),
  taxaRR: z.number(),
  taxaNoShow: z.number(),
  avgLeadToRaDays: z.number().nullable(),
  avgLeadToWonDays: z.number().nullable(),
});

export type AtendimentoMetrics = z.infer<typeof AtendimentoMetricsSchema>;

// ─── Closer Gerencial ────────────────────────────────────────────────────

const CloserRowSchema = z.object({
  closerId: z.string(),
  closerNome: z.string().nullable(),
  rr: z.number(),
  won: z.number(),
  valorTotal: z.string(),
  taxaWon: z.number(),
});

export const CloserGerencialMetricsSchema = z.object({
  totalRR: z.number(),
  totalWon: z.number(),
  valorTotal: z.string(),
  taxaWon: z.number(),
  porCloser: z.array(CloserRowSchema),
});

export type CloserGerencialMetrics = z.infer<typeof CloserGerencialMetricsSchema>;

// ─── Times e Funcoes ─────────────────────────────────────────────────────

export const TimeSummarySchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  membros: z.array(z.object({ id: z.string(), nome: z.string().nullable() })),
});
export type TimeSummary = z.infer<typeof TimeSummarySchema>;

export const FuncaoSummarySchema = z.object({
  id: z.string(),
  nome: z.string(),
  totalUsuarios: z.number(),
});
export type FuncaoSummary = z.infer<typeof FuncaoSummarySchema>;

// ─── PreVendas Weekly ────────────────────────────────────────────────────

const WeekDayPreVendasSchema = z.object({
  date: z.string(),     // "YYYY-MM-DD"
  dayName: z.string(),  // "Dom" | "Seg" | …
  ra: z.number(),
  rr: z.number(),
  noshow: z.number(),
});

export const PreVendasWeeklySchema = z.object({
  week: z.object({ start: z.string(), end: z.string() }),
  days: z.array(WeekDayPreVendasSchema),
  totals: z.object({ ra: z.number(), rr: z.number(), noshow: z.number() }),
});

export type PreVendasWeekly = z.infer<typeof PreVendasWeeklySchema>;

// ─── Closer Weekly ───────────────────────────────────────────────────────

const WeekDayCloserSchema = z.object({
  date: z.string(),
  dayName: z.string(),
  rr: z.number(),
  won: z.number(),
  valorTotal: z.string(),
});

export const CloserWeeklySchema = z.object({
  week: z.object({ start: z.string(), end: z.string() }),
  days: z.array(WeekDayCloserSchema),
  totals: z.object({ rr: z.number(), won: z.number(), valorTotal: z.string() }),
});

export type CloserWeekly = z.infer<typeof CloserWeeklySchema>;

// ─── Query params ─────────────────────────────────────────────────────────

export const MetricsQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type MetricsQuery = z.infer<typeof MetricsQuerySchema>;

// ─── Funil Comercial Dashboard (financeiro) ──────────────────────────────

export const FunilDashboardSchema = z.object({
  faturamentoTotal: z.number(),       // soma valor > 0
  faturamentoLiquido: z.number(),     // soma valor (inclui estornos negativos)
  faturamentoBlack: z.number(),
  faturamentoXp: z.number(),
  totalSpend: z.number(),             // total gasto em ads (vem do Meta)
  metaGlobal: z.number(),             // meta mensal env
  wonCountTotal: z.number(),
  wonCountBlack: z.number(),
  wonCountXp: z.number(),
});

export type FunilDashboard = z.infer<typeof FunilDashboardSchema>;

// ─── Leads por Campanha Classificados ────────────────────────────────────

const LeadsByCampaignRowSchema = z.object({
  campaign: z.string(),
  mql1: z.number(),
  mql2: z.number(),
  mql3: z.number(),
  desqualificado: z.number(),
  total: z.number(),
});

export const LeadsByCampaignSchema = z.object({
  data: z.array(LeadsByCampaignRowSchema),
});

export type LeadsByCampaignRow = z.infer<typeof LeadsByCampaignRowSchema>;
export type LeadsByCampaign = z.infer<typeof LeadsByCampaignSchema>;

// ─── Meta Ads Insights ───────────────────────────────────────────────────

const MetaAdRowSchema = z.object({
  campaign_name: z.string(),
  adset_name: z.string(),
  ad_name: z.string(),
  spend: z.number(),
  impressions: z.number(),
  clicks: z.number(),
});

const MetaDailyRowSchema = z.object({
  date: z.string(),                   // YYYY-MM-DD
  campaign_name: z.string(),
  adset_name: z.string(),
  ad_name: z.string(),
  spend: z.number(),
});

export const MetaAdsResponseSchema = z.object({
  ads: z.array(MetaAdRowSchema),
  daily: z.array(MetaDailyRowSchema),
});

export type MetaAdRow = z.infer<typeof MetaAdRowSchema>;
export type MetaDailyRow = z.infer<typeof MetaDailyRowSchema>;
export type MetaAdsResponse = z.infer<typeof MetaAdsResponseSchema>;

// ─── Leads Dashboard (classificação por MQL) ─────────────────────────────

export const LeadsSummarySchema = z.object({
  total: z.number(),
  descarte: z.number(),
  mql1: z.number(),
  mql2: z.number(),
  mql3: z.number(),
});

export const LeadsDashboardSchema = z.object({
  summary: LeadsSummarySchema,
  byDate: z.array(z.object({
    date: z.string(),
    total: z.number(),
    mql1: z.number(),
    mql2: z.number(),
    mql3: z.number(),
    descarte: z.number(),
  })),
  byHour: z.array(z.object({
    hour: z.number(),
    count: z.number(),
  })),
  byFaturamento: z.array(z.object({
    faturamento: z.string(),
    count: z.number(),
  })),
  topCampaigns: z.array(z.object({
    campaign: z.string(),
    count: z.number(),
  })),
  topSources: z.array(z.object({
    source: z.string(),
    count: z.number(),
  })),
  funnel: z.object({
    leads: z.number(),
    mql: z.number(),
    ra: z.number(),
    rr: z.number(),
    won: z.number(),
  }),
});

export const LeadsFiltersSchema = z.object({
  campaigns: z.array(z.string()),
  sources: z.array(z.object({
    source_id: z.string(),
    source_name: z.string(),
  })),
});

export type LeadsSummary = z.infer<typeof LeadsSummarySchema>;
export type LeadsDashboard = z.infer<typeof LeadsDashboardSchema>;
export type LeadsFilters = z.infer<typeof LeadsFiltersSchema>;

// ─── Atendimento Dashboard completo ──────────────────────────────────────────

export const AtendimentoDashboardSchema = z.object({
  leadsTotal: z.number(),
  bantTotal: z.number(),
  raTotal: z.number(),
  rrTotal: z.number(),
  noshowTotal: z.number(),
  wonTotal: z.number(),
  bantComRa: z.number(),
  bantSemRa: z.number(),
  avgLeadToRaDays: z.number(),
  avgLeadToWonDays: z.number(),
  avgLeadToBantDays: z.number(),
});

export const AtendimentoSdrSchema = z.object({
  sdrId: z.number(),
  nome: z.string(),
});

export type AtendimentoDashboard = z.infer<typeof AtendimentoDashboardSchema>;
export type AtendimentoSdr = z.infer<typeof AtendimentoSdrSchema>;

// ─── Custos Dashboard (Meta Ads + Analytics) ──────────────────────────────

export const CustosPeriodRowSchema = z.object({
  period: z.string(),    // YYYY-MM-DD | YYYY-WNN | YYYY-MM
  spend: z.number(),
  leads: z.number(),
  noshow: z.number(),
  cpl: z.number(),       // cost per lead
  cpNoshow: z.number(),  // cost per no-show
});

export const CustosDashboardSchema = z.object({
  totalSpend: z.number(),
  leads: z.number(),
  mql: z.number(),
  ra: z.number(),
  rr: z.number(),
  won: z.number(),
  noshow: z.number(),
  cpl: z.number(),       // custo por lead
  cplq: z.number(),      // custo por lead qualificado (MQL)
  cpra: z.number(),      // custo por RA
  cprr: z.number(),      // custo por RR
  cpwon: z.number(),     // custo por Won
  cpNoshow: z.number(),  // custo por No-Show
  byPeriod: z.array(CustosPeriodRowSchema),
});

export const CustosFiltersSchema = z.object({
  campaigns: z.array(z.string()),
  adsets: z.array(z.object({ adset: z.string(), campaign: z.string() })),
  ads: z.array(z.object({ ad: z.string(), adset: z.string(), campaign: z.string() })),
});

export type CustosPeriodRow = z.infer<typeof CustosPeriodRowSchema>;
export type CustosDashboard = z.infer<typeof CustosDashboardSchema>;
export type CustosFilters = z.infer<typeof CustosFiltersSchema>;

// ─── Weekly SDR Metrics (Nutshell + Analytics) ───────────────────────────────

export const WeeklySdrMetricsSchema = z.object({
  sdrId: z.string(),
  nome: z.string(),
  newLeads: z.number(),
  tentativas: z.number(),
  semResposta: z.number(),
  lixeira: z.number(),
  repescagem: z.number(),
  vaiAgendar: z.number(),
  ra: z.number(),
  rr: z.number(),
  /** No-Show — counted directly from Nutshell activity type "[SDR] 🟡 No-show" (id 155). */
  noShow: z.number(),
  vaiFechar: z.number(),
  won: z.number(),
  /** null/undefined when row OK; string with error message when Nutshell fetch failed for this SDR. */
  error: z.string().nullable().optional(),
  /**
   * Per-field error messages when individual metric calls fail but the SDR row
   * still returns (other fields populated). Keys match internal metric names
   * (e.g. "newLead", "tentativas", "reuniaoAgendada", "vaiFechar").
   */
  fieldErrors: z.record(z.string()).optional(),
});

export const WeeklySdrDashboardSchema = z.array(WeeklySdrMetricsSchema);

export type WeeklySdrMetrics = z.infer<typeof WeeklySdrMetricsSchema>;
export type WeeklySdrDashboard = z.infer<typeof WeeklySdrDashboardSchema>;
