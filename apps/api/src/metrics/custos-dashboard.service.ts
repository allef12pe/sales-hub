import { Injectable } from "@nestjs/common";
import type { CustosDashboard, CustosFilters } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { MetaAdsService } from "../meta-ads/meta-ads.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ── Helpers ────────────────────────────────────────────────────────────────

function toYMD(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function deriveRange(startDate?: string, endDate?: string) {
  const today = new Date();
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 29);
  return {
    startDate: (startDate ?? toYMD(start)).slice(0, 10),
    endDate: (endDate ?? toYMD(today)).slice(0, 10),
  };
}

type Granularity = "day" | "week" | "month";

function periodKey(dateStr: string, granularity: Granularity): string {
  if (granularity === "month") return dateStr.slice(0, 7);
  if (granularity === "week") {
    const d = new Date(`${dateStr}T00:00:00Z`);
    const dow = d.getUTCDay(); // 0=Sun
    const diff = dow === 0 ? -6 : 1 - dow; // shift to Monday
    const mon = new Date(d);
    mon.setUTCDate(d.getUTCDate() + diff);
    return toYMD(mon);
  }
  return dateStr;
}

function safeDivide(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 100) / 100;
}

// ── Row types ──────────────────────────────────────────────────────────────

interface CountRow {
  total: bigint | number;
}

interface DailyCountRow {
  date: string;
  count: bigint | number;
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable()
export class CustosDashboardService {
  constructor(
    private readonly metaAds: MetaAdsService,
    private readonly prisma: PrismaService,
  ) {}

  async dashboard(
    startDate?: string,
    endDate?: string,
    campaign?: string,
    adset?: string,
    ad?: string,
    granularity: Granularity = "day",
  ): Promise<CustosDashboard> {
    const { startDate: sd, endDate: ed } = deriveRange(startDate, endDate);

    // ── 1. Meta Ads ──────────────────────────────────────────────────────
    const { ads: adsRaw, daily: dailyRaw } = await this.metaAds.getInsights(sd, ed);

    // Apply campaign/adset/ad filters
    const filterRow = <T extends { campaign_name: string; adset_name: string; ad_name: string }>(
      rows: T[],
    ): T[] =>
      rows.filter(
        (r) =>
          (campaign == null || r.campaign_name === campaign) &&
          (adset == null || r.adset_name === adset) &&
          (ad == null || r.ad_name === ad),
      );

    const filteredAds = filterRow(adsRaw);
    const filteredDaily = filterRow(dailyRaw);

    const totalSpend = filteredAds.reduce((s, r) => s + r.spend, 0);

    // Daily spend map: date → spend
    const spendByDate = new Map<string, number>();
    for (const row of filteredDaily) {
      spendByDate.set(row.date, (spendByDate.get(row.date) ?? 0) + row.spend);
    }

    // ── 2. Analytics counts (parallel) ──────────────────────────────────
    const MQL_FATURAMENTOS = [
      "50 A 100MIL",
      "100 A 250 MIL",
      "250 A 500 MIL",
      "500 MIL A 1 MILHAO",
      "1 A 5 MILHOES",
      "5 A 25 MILHOES",
      "25 A 50 MILHOES",
      "+50 MILHOES",
    ];

    const [
      leadsRows,
      mqlRows,
      raRows,
      rrRows,
      wonRows,
      noshowRows,
      leadsDailyRows,
      noshowDailyRows,
    ] = await Promise.all([
      // total leads
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.leads_formulario
        WHERE created_at >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${ed} || 'T23:59:59-03:00')::timestamptz
      `,

      // MQL leads
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.leads_formulario
        WHERE created_at >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${ed} || 'T23:59:59-03:00')::timestamptz
          AND (
            faturamento = ANY(${MQL_FATURAMENTOS})
            OR (possui100k = true AND step_submitted IN (2, 3))
          )
      `,

      // RA
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.reuniao_agendada
        WHERE agendada_para >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND agendada_para <= (${ed} || 'T23:59:59-03:00')::timestamptz
      `,

      // RR
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.reuniao
        WHERE data_realizada >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND data_realizada <= (${ed} || 'T23:59:59-03:00')::timestamptz
      `,

      // Won
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.wons
        WHERE data_won >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND data_won <= (${ed} || 'T23:59:59-03:00')::timestamptz
      `,

      // No-show
      this.prisma.$queryRaw<CountRow[]>`
        SELECT count(*)::bigint AS total
        FROM analytics.noshow
        WHERE logado_em >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND logado_em <= (${ed} || 'T23:59:59-03:00')::timestamptz
      `,

      // Leads by day
      this.prisma.$queryRaw<DailyCountRow[]>`
        SELECT
          (created_at AT TIME ZONE 'America/Sao_Paulo')::date::text AS date,
          count(*)::bigint AS count
        FROM analytics.leads_formulario
        WHERE created_at >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND created_at <= (${ed} || 'T23:59:59-03:00')::timestamptz
        GROUP BY 1
        ORDER BY 1
      `,

      // No-show by day
      this.prisma.$queryRaw<DailyCountRow[]>`
        SELECT
          (logado_em AT TIME ZONE 'America/Sao_Paulo')::date::text AS date,
          count(*)::bigint AS count
        FROM analytics.noshow
        WHERE logado_em >= (${sd} || 'T00:00:00-03:00')::timestamptz
          AND logado_em <= (${ed} || 'T23:59:59-03:00')::timestamptz
        GROUP BY 1
        ORDER BY 1
      `,
    ]);

    const leads = Number(leadsRows[0]?.total ?? 0);
    const mql = Number(mqlRows[0]?.total ?? 0);
    const ra = Number(raRows[0]?.total ?? 0);
    const rr = Number(rrRows[0]?.total ?? 0);
    const won = Number(wonRows[0]?.total ?? 0);
    const noshow = Number(noshowRows[0]?.total ?? 0);

    // ── 3. Compute period breakdowns ─────────────────────────────────────
    const leadsByDate = new Map<string, number>();
    for (const r of leadsDailyRows) leadsByDate.set(r.date, Number(r.count));

    const noshowByDate = new Map<string, number>();
    for (const r of noshowDailyRows) noshowByDate.set(r.date, Number(r.count));

    // Union of all dates with data
    const allDates = new Set([
      ...spendByDate.keys(),
      ...leadsByDate.keys(),
      ...noshowByDate.keys(),
    ]);

    // Aggregate into period buckets
    type PeriodBucket = { spend: number; leads: number; noshow: number };
    const periodMap = new Map<string, PeriodBucket>();

    for (const date of allDates) {
      const key = periodKey(date, granularity);
      const cur = periodMap.get(key) ?? { spend: 0, leads: 0, noshow: 0 };
      cur.spend += spendByDate.get(date) ?? 0;
      cur.leads += leadsByDate.get(date) ?? 0;
      cur.noshow += noshowByDate.get(date) ?? 0;
      periodMap.set(key, cur);
    }

    const byPeriod = [...periodMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, data]) => ({
        period,
        spend: Math.round(data.spend * 100) / 100,
        leads: data.leads,
        noshow: data.noshow,
        cpl: safeDivide(data.spend, data.leads),
        cpNoshow: safeDivide(data.spend, data.noshow),
      }));

    return {
      totalSpend: Math.round(totalSpend * 100) / 100,
      leads,
      mql,
      ra,
      rr,
      won,
      noshow,
      cpl: safeDivide(totalSpend, leads),
      cplq: safeDivide(totalSpend, mql),
      cpra: safeDivide(totalSpend, ra),
      cprr: safeDivide(totalSpend, rr),
      cpwon: safeDivide(totalSpend, won),
      cpNoshow: safeDivide(totalSpend, noshow),
      byPeriod,
    };
  }

  /**
   * Returns distinct campaigns/adsets/ads for the given date range,
   * derived from Meta Ads daily data.
   */
  async filters(startDate?: string, endDate?: string): Promise<CustosFilters> {
    const { startDate: sd, endDate: ed } = deriveRange(startDate, endDate);
    const { daily } = await this.metaAds.getInsights(sd, ed);

    const campaignSet = new Set<string>();
    const adsetMap = new Map<string, string>(); // adset_name → campaign_name
    const adMap = new Map<string, { adset: string; campaign: string }>();

    for (const row of daily) {
      if (row.campaign_name && row.campaign_name !== "(sem campanha)") {
        campaignSet.add(row.campaign_name);
      }
      if (row.adset_name && row.adset_name !== "(sem conjunto)") {
        adsetMap.set(row.adset_name, row.campaign_name);
      }
      if (row.ad_name && row.ad_name !== "(sem anúncio)") {
        adMap.set(row.ad_name, {
          adset: row.adset_name,
          campaign: row.campaign_name,
        });
      }
    }

    return {
      campaigns: [...campaignSet].sort(),
      adsets: [...adsetMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([adset, campaign]) => ({ adset, campaign })),
      ads: [...adMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([ad, { adset, campaign }]) => ({ ad, adset, campaign })),
    };
  }
}
