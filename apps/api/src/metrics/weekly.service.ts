import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { PreVendasWeekly, CloserWeekly, MetricsQuery } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getWeekRange(query: MetricsQuery): { start: Date; end: Date } {
  let start: Date;
  if (query.startDate) {
    // Parse as UTC midnight to avoid timezone-dependent shifts
    start = new Date(query.startDate + "T00:00:00.000Z");
  } else {
    const now = new Date();
    const mondayOffset = (now.getUTCDay() + 6) % 7; // days back to Monday
    start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - mondayOffset),
    );
  }

  let end: Date;
  if (query.endDate) {
    // Add 1 day to make it exclusive upper bound
    const endDay = new Date(query.endDate + "T00:00:00.000Z");
    end = new Date(endDay.getTime() + 86_400_000);
  } else {
    end = new Date(start.getTime() + 7 * 86_400_000);
  }

  return { start, end };
}

function buildDaySlots(start: Date, endExclusive: Date): Map<string, string> {
  const map = new Map<string, string>();
  const cur = new Date(start);
  while (cur < endExclusive) {
    map.set(toYMD(cur), DAY_NAMES[cur.getUTCDay()]!);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return map;
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable()
export class WeeklyService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── PreVendas Weekly ──────────────────────────────────────────────────

  async preVendasWeekly(query: MetricsQuery): Promise<PreVendasWeekly> {
    const { start, end } = getWeekRange(query);
    const slots = buildDaySlots(start, end);

    type RawRow = { date: string; ra: bigint; rr: bigint; noshow: bigint };

    const rows = await this.prisma.$queryRaw<RawRow[]>`
      SELECT
        (data_agendada::date)::text                                          AS date,
        COUNT(*) FILTER (WHERE status_id = ANY(ARRAY[1,2,3,5]::bigint[]))   AS ra,
        COUNT(*) FILTER (WHERE status_id = 2)                               AS rr,
        COUNT(*) FILTER (WHERE status_id = 3)                               AS noshow
      FROM analytics.reuniao
      WHERE deletado = false
        AND data_agendada >= ${start}::timestamptz
        AND data_agendada < ${end}::timestamptz
      GROUP BY 1
      ORDER BY 1
    `;

    const byDate = new Map(rows.map(r => [r.date, r]));

    const days = Array.from(slots.entries()).map(([date, dayName]) => {
      const r = byDate.get(date);
      return {
        date,
        dayName,
        ra: Number(r?.ra ?? 0n),
        rr: Number(r?.rr ?? 0n),
        noshow: Number(r?.noshow ?? 0n),
      };
    });

    const totals = days.reduce(
      (acc, d) => ({ ra: acc.ra + d.ra, rr: acc.rr + d.rr, noshow: acc.noshow + d.noshow }),
      { ra: 0, rr: 0, noshow: 0 },
    );

    const endIncl = new Date(end.getTime() - 1);
    return { week: { start: toYMD(start), end: toYMD(endIncl) }, days, totals };
  }

  // ─── Closer Weekly ─────────────────────────────────────────────────────

  async closerWeekly(query: MetricsQuery): Promise<CloserWeekly> {
    const { start, end } = getWeekRange(query);
    const slots = buildDaySlots(start, end);

    type RRRow = { date: string; rr: bigint };
    type WonRow = { date: string; won: bigint; valor: Prisma.Decimal };

    const [rrRows, wonRows] = await Promise.all([
      this.prisma.$queryRaw<RRRow[]>`
        SELECT (data_agendada::date)::text AS date, COUNT(*) AS rr
        FROM analytics.reuniao
        WHERE deletado = false
          AND status_id = 2
          AND data_agendada >= ${start}::timestamptz
          AND data_agendada < ${end}::timestamptz
        GROUP BY 1
        ORDER BY 1
      `,
      this.prisma.$queryRaw<WonRow[]>`
        SELECT
          (data_won::date)::text           AS date,
          COUNT(*)                         AS won,
          COALESCE(SUM(valor), 0)          AS valor
        FROM analytics.won
        WHERE deletado = false
          AND data_won >= ${start}::timestamptz
          AND data_won < ${end}::timestamptz
        GROUP BY 1
        ORDER BY 1
      `,
    ]);

    const rrByDate = new Map(rrRows.map(r => [r.date, r]));
    const wonByDate = new Map(wonRows.map(r => [r.date, r]));

    const days = Array.from(slots.entries()).map(([date, dayName]) => {
      const rr = rrByDate.get(date);
      const won = wonByDate.get(date);
      return {
        date,
        dayName,
        rr: Number(rr?.rr ?? 0n),
        won: Number(won?.won ?? 0n),
        valorTotal: (won?.valor ?? new Prisma.Decimal(0)).toFixed(2),
      };
    });

    const totals = days.reduce(
      (acc, d) => ({
        rr: acc.rr + d.rr,
        won: acc.won + d.won,
        valorTotal: (parseFloat(acc.valorTotal) + parseFloat(d.valorTotal)).toFixed(2),
      }),
      { rr: 0, won: 0, valorTotal: "0.00" },
    );

    const endIncl = new Date(end.getTime() - 1);
    return { week: { start: toYMD(start), end: toYMD(endIncl) }, days, totals };
  }
}
