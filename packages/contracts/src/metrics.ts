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
