import { Injectable } from "@nestjs/common";
import type {
  AtendimentoDashboard,
  AtendimentoSdr,
  MetricsQuery,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ── Helpers ────────────────────────────────────────────────────────────────

function toYMD(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function deriveRange(query: MetricsQuery) {
  const today = new Date();
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 29);
  return {
    startDate: (query.startDate ?? toYMD(start)).slice(0, 10),
    endDate: (query.endDate ?? toYMD(today)).slice(0, 10),
  };
}

// ── Row types ──────────────────────────────────────────────────────────────

interface DashboardRow {
  leads_total: bigint | number;
  bant_total: bigint | number;
  ra_total: bigint | number;
  rr_total: bigint | number;
  noshow_total: bigint | number;
  won_total: bigint | number;
  bant_com_ra: bigint | number;
  bant_sem_ra: bigint | number;
  avg_lead_to_ra_days: number | string | null;
  avg_lead_to_won_days: number | string | null;
  avg_lead_to_bant_days: number | string | null;
}

interface SdrRow {
  sdr_id: number;
  nome: string;
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable()
export class AtendimentoDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /api/metrics/atendimento/dashboard
   * Replica `get_atendimento_data` sem usar RPCs Supabase.
   * sdrId = nutshell_id do SDR (integer), null = sem filtro.
   */
  async dashboard(
    query: MetricsQuery,
    sdrId?: number,
  ): Promise<AtendimentoDashboard> {
    const { startDate, endDate } = deriveRange(query);
    const sdrParam: number | null = sdrId ?? null;

    const rows = await this.prisma.$queryRaw<DashboardRow[]>`
      SELECT
        -- Leads no período
        (SELECT count(*)::bigint
         FROM analytics.leads_formulario
         WHERE created_at >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND created_at <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS leads_total,

        -- BANTs no período
        (SELECT count(*)::bigint
         FROM analytics.bant
         WHERE logado_em >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND logado_em <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS bant_total,

        -- Reuniões Agendadas
        (SELECT count(*)::bigint
         FROM analytics.reuniao_agendada
         WHERE agendada_para >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND agendada_para <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS ra_total,

        -- Reuniões Realizadas
        (SELECT count(*)::bigint
         FROM analytics.reuniao
         WHERE data_realizada >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND data_realizada <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS rr_total,

        -- No-Shows
        (SELECT count(*)::bigint
         FROM analytics.noshow
         WHERE logado_em >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND logado_em <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS noshow_total,

        -- Won
        (SELECT count(*)::bigint
         FROM analytics.wons
         WHERE data_won >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND data_won <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR sdr_id = ${sdrParam}::int)
        ) AS won_total,

        -- BANTs que geraram RA
        (SELECT count(*)::bigint
         FROM analytics.bant b
         WHERE b.logado_em >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND b.logado_em <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR b.sdr_id = ${sdrParam}::int)
           AND EXISTS (
             SELECT 1 FROM analytics.reuniao_agendada ra
             WHERE ra.lead_id = b.lead_id
           )
        ) AS bant_com_ra,

        -- BANTs sem RA
        (SELECT count(*)::bigint
         FROM analytics.bant b
         WHERE b.logado_em >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND b.logado_em <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND (${sdrParam}::int IS NULL OR b.sdr_id = ${sdrParam}::int)
           AND NOT EXISTS (
             SELECT 1 FROM analytics.reuniao_agendada ra
             WHERE ra.lead_id = b.lead_id
           )
        ) AS bant_sem_ra,

        -- Tempo médio Lead → RA (dias)
        (SELECT COALESCE(
           round(avg(
             EXTRACT(EPOCH FROM (ra.agendada_para - lf.created_at)) / 86400
           )::numeric, 1),
           0
         )
         FROM analytics.leads_formulario lf
         JOIN analytics.reuniao_agendada ra ON lf.nutshell_lead_id = ra.lead_id
         WHERE ra.agendada_para >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND ra.agendada_para <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND ra.agendada_para >= lf.created_at
           AND (${sdrParam}::int IS NULL OR ra.sdr_id = ${sdrParam}::int)
        ) AS avg_lead_to_ra_days,

        -- Tempo médio Lead → Won (dias)
        (SELECT COALESCE(
           round(avg(
             EXTRACT(EPOCH FROM (w.data_won - lf.created_at)) / 86400
           )::numeric, 1),
           0
         )
         FROM analytics.leads_formulario lf
         JOIN analytics.wons w ON lf.nutshell_lead_id = w.lead_id::bigint
         WHERE w.data_won >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND w.data_won <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND w.data_won >= lf.created_at
           AND (${sdrParam}::int IS NULL OR w.sdr_id = ${sdrParam}::int)
        ) AS avg_lead_to_won_days,

        -- Tempo médio Lead → Primeiro Contato BANT (dias)
        (SELECT COALESCE(
           round(avg(
             EXTRACT(EPOCH FROM (b.logado_em - lf.created_at)) / 86400
           )::numeric, 1),
           0
         )
         FROM analytics.leads_formulario lf
         JOIN analytics.bant b ON lf.nutshell_lead_id = b.lead_id
         WHERE b.logado_em >= (${startDate} || 'T00:00:00-03:00')::timestamptz
           AND b.logado_em <= (${endDate}   || 'T23:59:59-03:00')::timestamptz
           AND b.logado_em >= lf.created_at
           AND (${sdrParam}::int IS NULL OR b.sdr_id = ${sdrParam}::int)
        ) AS avg_lead_to_bant_days
    `;

    const r = rows[0] ?? {
      leads_total: 0, bant_total: 0, ra_total: 0, rr_total: 0,
      noshow_total: 0, won_total: 0, bant_com_ra: 0, bant_sem_ra: 0,
      avg_lead_to_ra_days: null, avg_lead_to_won_days: null, avg_lead_to_bant_days: null,
    };

    return {
      leadsTotal: Number(r.leads_total),
      bantTotal: Number(r.bant_total),
      raTotal: Number(r.ra_total),
      rrTotal: Number(r.rr_total),
      noshowTotal: Number(r.noshow_total),
      wonTotal: Number(r.won_total),
      bantComRa: Number(r.bant_com_ra),
      bantSemRa: Number(r.bant_sem_ra),
      avgLeadToRaDays: Number(r.avg_lead_to_ra_days ?? 0),
      avgLeadToWonDays: Number(r.avg_lead_to_won_days ?? 0),
      avgLeadToBantDays: Number(r.avg_lead_to_bant_days ?? 0),
    };
  }

  /**
   * GET /api/metrics/atendimento/sdrs
   * Lista SDRs com nutshell_id para o filtro.
   */
  async sdrs(): Promise<AtendimentoSdr[]> {
    const rows = await this.prisma.$queryRaw<SdrRow[]>`
      SELECT
        u.nutshell_id::int AS sdr_id,
        u.nome::text
      FROM analytics.usuarios u
      WHERE u.nutshell_id IS NOT NULL
      ORDER BY u.nome
    `;

    return rows.map((r) => ({
      sdrId: Number(r.sdr_id),
      nome: r.nome,
    }));
  }
}
