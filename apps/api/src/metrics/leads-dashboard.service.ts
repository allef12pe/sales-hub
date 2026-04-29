import { Injectable } from "@nestjs/common";
import type {
  LeadsDashboard,
  LeadsFilters,
  MetricsQuery,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ── Helpers ────────────────────────────────────────────────────────────────

interface DateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

function toYMD(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function deriveRange(query: MetricsQuery): DateRange {
  const today = new Date();
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 29);

  const startDate = (query.startDate ?? toYMD(start)).slice(0, 10);
  const endDate   = (query.endDate   ?? toYMD(today)).slice(0, 10);

  return { startDate, endDate };
}

// ── Raw row types ──────────────────────────────────────────────────────────

interface SummaryRow {
  total: bigint | number;
  descarte: bigint | number;
  mql1: bigint | number;
  mql2: bigint | number;
  mql3: bigint | number;
}

interface ByDateRow {
  date: Date | string;
  total: bigint | number;
  mql1: bigint | number;
  mql2: bigint | number;
  mql3: bigint | number;
  descarte: bigint | number;
}

interface ByHourRow {
  hour: number;
  count: bigint | number;
}

interface ByFaturamentoRow {
  faturamento: string;
  count: bigint | number;
}

interface TopCampaignRow {
  campaign: string;
  count: bigint | number;
}

interface TopSourceRow {
  source: string;
  count: bigint | number;
}

interface FunnelRow {
  leads: bigint | number;
  mql: bigint | number;
  ra: bigint | number;
  rr: bigint | number;
  won: bigint | number;
}

interface DistinctCampaignRow {
  campaign: string;
}

interface DistinctSourceRow {
  source_id: string;
  source_name: string;
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable()
export class LeadsDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /api/metrics/leads/dashboard
   * Replica lógica das RPCs do legado sem usar Supabase functions.
   * Filtra por campaign e/ou source quando fornecidos.
   */
  async dashboard(
    query: MetricsQuery,
    campaign?: string,
    source?: string,
  ): Promise<LeadsDashboard> {
    const { startDate, endDate } = deriveRange(query);

    // null coalesced params — Prisma will bind as SQL NULL when undefined
    const campaignParam: string | null = campaign ?? null;
    const sourceParam: string | null = source ?? null;

    const [
      summaryRows,
      byDateRows,
      byHourRows,
      byFaturamentoRows,
      topCampaignRows,
      topSourceRows,
      funnelRows,
    ] = await Promise.all([
      // 1 — summary
      this.prisma.$queryRaw<SummaryRow[]>`
        SELECT
          count(*)::bigint AS total,
          count(*) FILTER (
            WHERE (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
              AND (possui100k IS NULL OR possui100k = false)
          )::bigint AS descarte,
          count(*) FILTER (
            WHERE faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
              '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
              '25 A 50 MILHOES','+50 MILHOES')
          )::bigint AS mql1,
          count(*) FILTER (WHERE possui100k = true AND step_submitted = 2)::bigint AS mql2,
          count(*) FILTER (WHERE possui100k = true AND step_submitted = 3)::bigint AS mql3
        FROM analytics.leads_formulario
        WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
          AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
      `,

      // 2 — byDate
      this.prisma.$queryRaw<ByDateRow[]>`
        SELECT
          (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS date,
          count(*)::bigint AS total,
          count(*) FILTER (
            WHERE faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
              '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
              '25 A 50 MILHOES','+50 MILHOES')
          )::bigint AS mql1,
          count(*) FILTER (WHERE possui100k = true AND step_submitted = 2)::bigint AS mql2,
          count(*) FILTER (WHERE possui100k = true AND step_submitted = 3)::bigint AS mql3,
          count(*) FILTER (
            WHERE (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
              AND (possui100k IS NULL OR possui100k = false)
          )::bigint AS descarte
        FROM analytics.leads_formulario
        WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
          AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
        GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
        ORDER BY date
      `,

      // 3 — byHour
      this.prisma.$queryRaw<ByHourRow[]>`
        SELECT
          extract(hour FROM created_at AT TIME ZONE 'America/Sao_Paulo')::int AS hour,
          count(*)::bigint AS count
        FROM analytics.leads_formulario
        WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
          AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
        GROUP BY hour
        ORDER BY hour
      `,

      // 4 — byFaturamento
      this.prisma.$queryRaw<ByFaturamentoRow[]>`
        SELECT
          COALESCE(faturamento, 'SEM INFO') AS faturamento,
          count(*)::bigint AS count
        FROM analytics.leads_formulario
        WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
          AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
        GROUP BY COALESCE(faturamento, 'SEM INFO')
        ORDER BY count DESC
      `,

      // 5 — topCampaigns (MQL only, campaign filter skipped — source filter applies)
      this.prisma.$queryRaw<TopCampaignRow[]>`
        SELECT
          COALESCE(campaign, 'Sem Campanha') AS campaign,
          count(*)::bigint AS count
        FROM analytics.leads_formulario
        WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
            '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
            '25 A 50 MILHOES','+50 MILHOES')
          AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
        GROUP BY COALESCE(campaign, 'Sem Campanha')
        ORDER BY count DESC
        LIMIT 10
      `,

      // 6 — topSources (MQL only, source filter skipped — campaign filter applies)
      this.prisma.$queryRaw<TopSourceRow[]>`
        SELECT s.nome AS source, count(*)::bigint AS count
        FROM analytics.leads_formulario lf
        JOIN analytics.sources s ON s.tag = lf.source_tag
        WHERE lf.created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND lf.created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND lf.faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
            '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
            '25 A 50 MILHOES','+50 MILHOES')
          AND (${campaignParam}::text IS NULL OR lf.campaign = ${campaignParam}::text)
        GROUP BY s.nome
        ORDER BY count DESC
        LIMIT 10
      `,

      // 7 — funnel (5 stages)
      this.prisma.$queryRaw<FunnelRow[]>`
        SELECT
          (SELECT count(*)::bigint
           FROM analytics.leads_formulario
           WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
             AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
             AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
             AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
          ) AS leads,
          (SELECT count(*)::bigint
           FROM analytics.leads_formulario
           WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
             AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
             AND (${campaignParam}::text IS NULL OR campaign = ${campaignParam}::text)
             AND (${sourceParam}::text IS NULL OR source_tag = ${sourceParam}::text)
             AND (
               faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
                 '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
                 '25 A 50 MILHOES','+50 MILHOES')
               OR (possui100k = true AND step_submitted IN (2, 3))
             )
          ) AS mql,
          (SELECT count(*)::bigint
           FROM analytics.reuniao_agendada
           WHERE agendada_para >= (${startDate} || 'T00:00:00-03:00')::timestamptz
             AND agendada_para <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          ) AS ra,
          (SELECT count(*)::bigint
           FROM analytics.reuniao
           WHERE data_realizada >= (${startDate} || 'T00:00:00-03:00')::timestamptz
             AND data_realizada <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          ) AS rr,
          (SELECT count(*)::bigint
           FROM analytics.wons
           WHERE data_won >= (${startDate} || 'T00:00:00-03:00')::timestamptz
             AND data_won <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          ) AS won
      `,
    ]);

    const s = summaryRows[0] ?? { total: 0, descarte: 0, mql1: 0, mql2: 0, mql3: 0 };
    const f = funnelRows[0] ?? { leads: 0, mql: 0, ra: 0, rr: 0, won: 0 };

    return {
      summary: {
        total: Number(s.total),
        descarte: Number(s.descarte),
        mql1: Number(s.mql1),
        mql2: Number(s.mql2),
        mql3: Number(s.mql3),
      },
      byDate: byDateRows.map((r) => ({
        date: r.date instanceof Date
          ? r.date.toISOString().slice(0, 10)
          : String(r.date).slice(0, 10),
        total: Number(r.total),
        mql1: Number(r.mql1),
        mql2: Number(r.mql2),
        mql3: Number(r.mql3),
        descarte: Number(r.descarte),
      })),
      byHour: byHourRows.map((r) => ({
        hour: Number(r.hour),
        count: Number(r.count),
      })),
      byFaturamento: byFaturamentoRows.map((r) => ({
        faturamento: r.faturamento,
        count: Number(r.count),
      })),
      topCampaigns: topCampaignRows.map((r) => ({
        campaign: r.campaign,
        count: Number(r.count),
      })),
      topSources: topSourceRows.map((r) => ({
        source: r.source,
        count: Number(r.count),
      })),
      funnel: {
        leads: Number(f.leads),
        mql: Number(f.mql),
        ra: Number(f.ra),
        rr: Number(f.rr),
        won: Number(f.won),
      },
    };
  }

  /**
   * GET /api/metrics/leads/filters
   * Retorna campanhas e sources distintos (sem filtro de data — para os selects).
   */
  async filters(): Promise<LeadsFilters> {
    const [campaignRows, sourceRows] = await Promise.all([
      this.prisma.$queryRaw<DistinctCampaignRow[]>`
        SELECT DISTINCT campaign
        FROM analytics.leads_formulario
        WHERE campaign IS NOT NULL AND campaign <> ''
        ORDER BY campaign
      `,
      this.prisma.$queryRaw<DistinctSourceRow[]>`
        SELECT DISTINCT lf.source_tag AS source_id, s.nome AS source_name
        FROM analytics.leads_formulario lf
        JOIN analytics.sources s ON s.tag = lf.source_tag
        WHERE lf.source_tag IS NOT NULL AND lf.source_tag <> ''
        ORDER BY s.nome
      `,
    ]);

    return {
      campaigns: campaignRows.map((r) => r.campaign),
      sources: sourceRows.map((r) => ({
        source_id: r.source_id,
        source_name: r.source_name,
      })),
    };
  }
}

