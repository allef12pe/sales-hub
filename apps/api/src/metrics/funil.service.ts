import { Injectable } from "@nestjs/common";
import type { FunilDashboard, LeadsByCampaign, LeadsByCampaignRow, MetricsQuery } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ── Helpers ────────────────────────────────────────────────────────────────

interface DateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

function deriveRange(query: MetricsQuery): DateRange {
  // Default: últimos 29 dias (30 dias incluindo hoje)
  const today = new Date();
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 29);

  const startDate = (query.startDate ?? toYMD(start));
  const endDate = (query.endDate ?? toYMD(today));

  // Se vier ISO completo, fatia só YYYY-MM-DD
  return {
    startDate: startDate.slice(0, 10),
    endDate: endDate.slice(0, 10),
  };
}

function toYMD(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ── Row types ──────────────────────────────────────────────────────────────

interface DashboardRow {
  faturamento_total: string | number;
  faturamento_liquido: string | number;
  faturamento_black: string | number;
  faturamento_xp: string | number;
  won_count: bigint | number;
  won_count_black: bigint | number;
  won_count_xp: bigint | number;
}

interface LeadsByCampaignRawRow {
  campaign: string;
  mql1: bigint | number;
  mql2: bigint | number;
  mql3: bigint | number;
  desqualificado: bigint | number;
  total: bigint | number;
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable()
export class FunilService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /api/metrics/funil/dashboard
   *
   * Replica `get_custos_data` (apenas campos financeiros usados no /comercial/funil).
   * Lógica BRT (-03:00) preservada para casar com totais legados.
   * Filtra wons "válidos": exclui sinal=true quando há won principal sem sinal no mesmo lead.
   */
  async dashboard(query: MetricsQuery): Promise<FunilDashboard> {
    const { startDate, endDate } = deriveRange(query);

    const rows = await this.prisma.$queryRaw<DashboardRow[]>`
      WITH valid_wons AS (
        SELECT w.valor, w.produto
        FROM analytics.wons w
        WHERE w.data_won >= (${startDate} || 'T00:00:00-03:00')::timestamptz
          AND w.data_won <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
          AND (
            (w.sinal IS NULL OR w.sinal = false)
            OR (w.sinal = true AND NOT EXISTS (
              SELECT 1 FROM analytics.wons w2
              WHERE w2.lead_id = w.lead_id
                AND (w2.sinal IS NULL OR w2.sinal = false)
            ))
          )
      )
      SELECT
        COALESCE(SUM(v.valor) FILTER (WHERE v.valor > 0), 0)::numeric                             AS faturamento_total,
        COALESCE(SUM(v.valor), 0)::numeric                                                        AS faturamento_liquido,
        COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'BLACK'), 0)::numeric              AS faturamento_black,
        COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'XP'), 0)::numeric                 AS faturamento_xp,
        COUNT(*)::bigint                                                                          AS won_count,
        COUNT(*) FILTER (WHERE upper(v.produto) = 'BLACK')::bigint                                AS won_count_black,
        COUNT(*) FILTER (WHERE upper(v.produto) = 'XP')::bigint                                   AS won_count_xp
      FROM valid_wons v;
    `;

    const r = rows[0] ?? {
      faturamento_total: 0,
      faturamento_liquido: 0,
      faturamento_black: 0,
      faturamento_xp: 0,
      won_count: 0,
      won_count_black: 0,
      won_count_xp: 0,
    };

    const metaGlobal = Number(process.env["META_MENSAL_FATURAMENTO"] ?? 0);

    return {
      faturamentoTotal: Number(r.faturamento_total),
      faturamentoLiquido: Number(r.faturamento_liquido),
      faturamentoBlack: Number(r.faturamento_black),
      faturamentoXp: Number(r.faturamento_xp),
      totalSpend: 0, // computado no frontend a partir de useMetaAds
      metaGlobal: Number.isFinite(metaGlobal) ? metaGlobal : 0,
      wonCountTotal: Number(r.won_count),
      wonCountBlack: Number(r.won_count_black),
      wonCountXp: Number(r.won_count_xp),
    };
  }

  /**
   * GET /api/metrics/funil/leads-by-campaign
   * Replica `get_leads_by_campaign_classified`.
   */
  async leadsByCampaign(query: MetricsQuery): Promise<LeadsByCampaign> {
    const { startDate, endDate } = deriveRange(query);

    const rows = await this.prisma.$queryRaw<LeadsByCampaignRawRow[]>`
      SELECT
        COALESCE(lf.campaign, 'Sem Campanha') AS campaign,
        COUNT(*) FILTER (WHERE lf.faturamento IN (
          '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
          '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
          '25 A 50 MILHOES','+50 MILHOES'
        ))::bigint AS mql1,
        COUNT(*) FILTER (WHERE lf.possui100k = true AND lf.step_submitted = 2)::bigint AS mql2,
        COUNT(*) FILTER (WHERE lf.possui100k = true AND lf.step_submitted = 3)::bigint AS mql3,
        COUNT(*) FILTER (
          WHERE (lf.faturamento IS NULL OR lf.faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
            AND (lf.possui100k IS NULL OR lf.possui100k = false)
        )::bigint AS desqualificado,
        COUNT(*)::bigint AS total
      FROM analytics.leads_formulario lf
      WHERE lf.created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
        AND lf.created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
      GROUP BY COALESCE(lf.campaign, 'Sem Campanha')
      ORDER BY total DESC;
    `;

    const data: LeadsByCampaignRow[] = rows.map((r) => ({
      campaign: r.campaign,
      mql1: Number(r.mql1),
      mql2: Number(r.mql2),
      mql3: Number(r.mql3),
      desqualificado: Number(r.desqualificado),
      total: Number(r.total),
    }));

    return { data };
  }
}
