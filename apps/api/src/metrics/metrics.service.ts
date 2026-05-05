import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type {
  PreVendasMetrics,
  SdrIndividualMetrics,
  CloserIndividualMetrics,
  CloserGerencialMetrics,
  LeadsMetrics,
  AtendimentoMetrics,
  MetricsQuery,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ─── Status IDs ───────────────────────────────────────────────────────────
// 1 = Agendada, 2 = Realizada (RR), 3 = No-Show, 4 = Cancelada, 5 = Retorno
const STATUS_RA = [BigInt(1), BigInt(2), BigInt(3), BigInt(5)]; // todas exceto cancelada
const STATUS_RR = BigInt(2);
const STATUS_NO_SHOW = BigInt(3);

function pct(num: number, den: number): number {
  if (den === 0) return 0;
  return Math.round((num / den) * 1000) / 10; // 1 decimal
}

function toYMD(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toYM(date: Date): string {
  return date.toISOString().slice(0, 7);
}

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Leads Metrics ──────────────────────────────────────────────────

  async leadsMetrics(query: MetricsQuery): Promise<LeadsMetrics> {
    const dateFilter: Prisma.LeadWhereInput["createdAt"] = {
      ...(query.startDate && { gte: new Date(query.startDate) }),
      ...(query.endDate && { lte: new Date(query.endDate) }),
    };

    const leads = await this.prisma.lead.findMany({
      where: {
        deletado: false,
        ...(Object.keys(dateFilter ?? {}).length > 0 && { createdAt: dateFilter }),
      },
      select: {
        etapaId: true,
        etapa: { select: { nome: true } },
        campaign: true,
        faturamento: true,
      },
    });

    // Agrupar por etapa
    const etapaMap = new Map<string, { nome: string | null; count: number }>();
    for (const l of leads) {
      if (!l.etapaId) continue;
      const key = l.etapaId.toString();
      const e = etapaMap.get(key) ?? { nome: l.etapa?.nome ?? null, count: 0 };
      etapaMap.set(key, { ...e, count: e.count + 1 });
    }

    const porEtapa = [...etapaMap.entries()].map(([etapaId, v]) => ({
      etapaId,
      etapaNome: v.nome,
      count: v.count,
    }));

    // Top campanhas
    const campaignMap = new Map<string, number>();
    for (const l of leads) {
      const key = l.campaign ?? "(sem campanha)";
      campaignMap.set(key, (campaignMap.get(key) ?? 0) + 1);
    }
    const topCampaigns = [...campaignMap.entries()]
      .map(([campaign, count]) => ({ campaign, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Por faturamento
    const fatMap = new Map<string, number>();
    for (const l of leads) {
      const key = l.faturamento ?? "(sem info)";
      fatMap.set(key, (fatMap.get(key) ?? 0) + 1);
    }
    const porFaturamento = [...fatMap.entries()].map(([faturamento, count]) => ({ faturamento, count }));

    return {
      totalPeriodo: leads.length,
      porEtapa,
      topCampaigns,
      porFaturamento,
    };
  }

  // ─── Atendimento ─────────────────────────────────────────────────────

  async atendimento(query: MetricsQuery): Promise<AtendimentoMetrics> {
    const { startDate, endDate } = query;

    const leadDateFilter: Prisma.LeadWhereInput["createdAt"] = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };

    const reuniaoDateFilter: Prisma.ReuniaoWhereInput["dataAgendada"] = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };

    const wonDateFilter: Prisma.WonWhereInput["createdAt"] = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };

    const [leadsTotal, raTotal, rrTotal, noshowTotal, wonTotal] = await Promise.all([
      this.prisma.lead.count({
        where: {
          deletado: false,
          ...(Object.keys(leadDateFilter ?? {}).length > 0 && { createdAt: leadDateFilter }),
        },
      }),
      this.prisma.reuniao.count({
        where: {
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          statusId: { in: STATUS_RA },
          ...(Object.keys(reuniaoDateFilter ?? {}).length > 0 && { dataAgendada: reuniaoDateFilter }),
        },
      }),
      this.prisma.reuniao.count({
        where: {
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          statusId: STATUS_RR,
          ...(Object.keys(reuniaoDateFilter ?? {}).length > 0 && { dataAgendada: reuniaoDateFilter }),
        },
      }),
      this.prisma.reuniao.count({
        where: {
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          statusId: STATUS_NO_SHOW,
          ...(Object.keys(reuniaoDateFilter ?? {}).length > 0 && { dataAgendada: reuniaoDateFilter }),
        },
      }),
      this.prisma.won.count({
        where: {
          deletado: false,
          ...(Object.keys(wonDateFilter ?? {}).length > 0 && { createdAt: wonDateFilter }),
        },
      }),
    ]);

    // Avg days lead -> primeira RA (raw query)
    type AvgRow = { avg_days: number | null };

    const raDateSql = startDate
      ? Prisma.sql`AND r.data_agendada >= ${new Date(startDate)}`
      : Prisma.empty;
    const raDateSqlEnd = endDate
      ? Prisma.sql`AND r.data_agendada <= ${new Date(endDate)}`
      : Prisma.empty;

    const wonDateSqlStart = startDate
      ? Prisma.sql`AND w.created_at >= ${new Date(startDate)}`
      : Prisma.empty;
    const wonDateSqlEnd = endDate
      ? Prisma.sql`AND w.created_at <= ${new Date(endDate)}`
      : Prisma.empty;

    const [avgRaResult, avgWonResult] = await Promise.all([
      this.prisma.$queryRaw<AvgRow[]>`
        SELECT ROUND(AVG(
          EXTRACT(EPOCH FROM (r.data_agendada - l.created_at)) / 86400
        )::NUMERIC, 1)::FLOAT AS avg_days
        FROM analytics.reuniao r
        JOIN analytics.leads_formulario l ON r.lead_id = l.id
        WHERE r.deletado = false
          AND l.deletado = false
          AND r.status_id = ANY(ARRAY[1,2,3,5]::BIGINT[])
          ${raDateSql}
          ${raDateSqlEnd}
      `,
      this.prisma.$queryRaw<AvgRow[]>`
        SELECT ROUND(AVG(
          EXTRACT(EPOCH FROM (w.created_at - l.created_at)) / 86400
        )::NUMERIC, 1)::FLOAT AS avg_days
        FROM analytics.wons w
        JOIN analytics.leads_formulario l ON l."leadNumber" = w.lead_number
        WHERE w.deletado = false
          AND l.deletado = false
          ${wonDateSqlStart}
          ${wonDateSqlEnd}
      `,
    ]);

    return {
      leadsTotal: Number(leadsTotal),
      raTotal: Number(raTotal),
      rrTotal: Number(rrTotal),
      noshowTotal: Number(noshowTotal),
      wonTotal: Number(wonTotal),
      taxaRA: pct(Number(raTotal), Number(leadsTotal)),
      taxaRR: pct(Number(rrTotal), Number(raTotal)),
      taxaNoShow: pct(Number(noshowTotal), Number(rrTotal) + Number(noshowTotal)),
      avgLeadToRaDays: avgRaResult[0]?.avg_days ?? null,
      avgLeadToWonDays: avgWonResult[0]?.avg_days ?? null,
    };
  }

  // ─── Pré-Vendas Gerencial ────────────────────────────────────────────

  async preVendasGerencial(query: MetricsQuery): Promise<PreVendasMetrics> {
    const { startDate, endDate } = query;

    const dateFilter: Prisma.ReuniaoWhereInput["dataAgendada"] = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };

    // Busca todas as reuniões no período com sdr incluso
    const reunioes = await this.prisma.reuniao.findMany({
      where: {
        deletado: false,
        lead: { id: { gt: BigInt(0) } },
        statusId: { in: [...STATUS_RA, STATUS_NO_SHOW] },
        ...(Object.keys(dateFilter ?? {}).length > 0 && { dataAgendada: dateFilter }),
      },
      select: {
        statusId: true,
        dataAgendada: true,
        sdrId: true,
        sdr: { select: { nome: true } },
      },
    });

    // Totais
    let totalRA = 0, totalRR = 0, totalNoShow = 0;

    // Agregações por dia
    const byDay = new Map<string, { ra: number; rr: number; noShow: number }>();

    // Agregações por SDR
    const bySdr = new Map<string, { nome: string | null; ra: number; rr: number; noShow: number }>();

    for (const r of reunioes) {
      const isRA = STATUS_RA.includes(r.statusId ?? BigInt(0));
      const isRR = r.statusId === STATUS_RR;
      const isNoShow = r.statusId === STATUS_NO_SHOW;

      if (!isRA && !isNoShow) continue;

      totalRA += isRA ? 1 : 0;
      totalRR += isRR ? 1 : 0;
      totalNoShow += isNoShow ? 1 : 0;

      // Por dia
      const day = toYMD(r.dataAgendada);
      const existing = byDay.get(day) ?? { ra: 0, rr: 0, noShow: 0 };
      byDay.set(day, {
        ra: existing.ra + (isRA ? 1 : 0),
        rr: existing.rr + (isRR ? 1 : 0),
        noShow: existing.noShow + (isNoShow ? 1 : 0),
      });

      // Por SDR
      if (r.sdrId) {
        const key = r.sdrId.toString();
        const es = bySdr.get(key) ?? { nome: r.sdr?.nome ?? null, ra: 0, rr: 0, noShow: 0 };
        bySdr.set(key, {
          nome: es.nome,
          ra: es.ra + (isRA ? 1 : 0),
          rr: es.rr + (isRR ? 1 : 0),
          noShow: es.noShow + (isNoShow ? 1 : 0),
        });
      }
    }

    const porDia = [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([data, v]) => ({ data, ...v }));

    const porSdr = [...bySdr.entries()].map(([sdrId, v]) => ({
      sdrId,
      sdrNome: v.nome,
      ra: v.ra,
      rr: v.rr,
      noShow: v.noShow,
      taxaRR: pct(v.rr, v.ra),
      taxaNoShow: pct(v.noShow, v.rr + v.noShow),
    }));

    return {
      totalRA,
      totalRR,
      totalNoShow,
      taxaRR: pct(totalRR, totalRA),
      taxaNoShow: pct(totalNoShow, totalRR + totalNoShow),
      porDia,
      porSdr,
    };
  }

  // ─── SDR Individual ──────────────────────────────────────────────────

  async sdrIndividual(userId: string, query: MetricsQuery): Promise<SdrIndividualMetrics> {
    const sdrBigId = BigInt(userId);

    const usuario = await this.prisma.usuario.findFirst({
      where: { id: sdrBigId, deletado: false },
      select: { id: true, nome: true, email: true, fotoUrl: true },
    });

    // Mês corrente
    const now = new Date();
    const mesStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const mesEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [mesAtualRows, periodoRows] = await Promise.all([
      this.prisma.reuniao.findMany({
        where: {
          sdrId: sdrBigId,
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          statusId: { in: [...STATUS_RA, STATUS_NO_SHOW] },
          dataAgendada: { gte: mesStart, lte: mesEnd },
        },
        select: { statusId: true },
      }),
      this.prisma.reuniao.findMany({
        where: {
          sdrId: sdrBigId,
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          statusId: { in: [...STATUS_RA, STATUS_NO_SHOW] },
          dataAgendada: {
            ...(query.startDate && { gte: new Date(query.startDate) }),
            ...(query.endDate && { lte: new Date(query.endDate) }),
          },
        },
        select: { statusId: true, dataAgendada: true },
      }),
    ]);

    const calcStats = (rows: { statusId: bigint | null }[]) => {
      const ra = rows.filter((r) => STATUS_RA.includes(r.statusId ?? BigInt(0))).length;
      const rr = rows.filter((r) => r.statusId === STATUS_RR).length;
      const noShow = rows.filter((r) => r.statusId === STATUS_NO_SHOW).length;
      return { ra, rr, noShow, taxaRR: pct(rr, ra), taxaNoShow: pct(noShow, rr + noShow) };
    };

    // Histórico 6 meses
    const historicoMap = new Map<string, { ra: number; rr: number; noShow: number }>();
    for (const r of periodoRows) {
      const mes = toYM(r.dataAgendada);
      const e = historicoMap.get(mes) ?? { ra: 0, rr: 0, noShow: 0 };
      const isRA = STATUS_RA.includes(r.statusId ?? BigInt(0));
      const isRR = r.statusId === STATUS_RR;
      const isNS = r.statusId === STATUS_NO_SHOW;
      historicoMap.set(mes, {
        ra: e.ra + (isRA ? 1 : 0),
        rr: e.rr + (isRR ? 1 : 0),
        noShow: e.noShow + (isNS ? 1 : 0),
      });
    }

    const historicoMensal = [...historicoMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mes, v]) => ({ mes, ...v }));

    return {
      usuario: {
        id: (usuario?.id ?? sdrBigId).toString(),
        nome: usuario?.nome ?? null,
        email: usuario?.email ?? null,
        fotoUrl: usuario?.fotoUrl ?? null,
      },
      mesAtual: calcStats(mesAtualRows),
      periodo: calcStats(periodoRows),
      historicoMensal,
    };
  }

  // ─── Closer Individual ──────────────────────────────────────────────

  async closerIndividual(userId: string, query: MetricsQuery): Promise<CloserIndividualMetrics> {
    const closerBigId = BigInt(userId);

    const usuario = await this.prisma.usuario.findFirst({
      where: { id: closerBigId, deletado: false },
      select: { id: true, nome: true, email: true, fotoUrl: true },
    });

    const now = new Date();
    const mesStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const mesEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const dateFilter = {
      ...(query.startDate && { gte: new Date(query.startDate) }),
      ...(query.endDate   && { lte: new Date(query.endDate) }),
    };

    const [mesRR, mesWon, periodoRR, periodoWon] = await Promise.all([
      this.prisma.reuniao.findMany({
        where: { closerId: closerBigId, statusId: STATUS_RR, deletado: false,
                 lead: { id: { gt: BigInt(0) } },
                 dataAgendada: { gte: mesStart, lte: mesEnd } },
        select: { statusId: true },
      }),
      this.prisma.won.findMany({
        where: { closerId: closerBigId, deletado: false,
                 createdAt: { gte: mesStart, lte: mesEnd } },
        select: { valor: true, createdAt: true },
      }),
      this.prisma.reuniao.findMany({
        where: { closerId: closerBigId, statusId: STATUS_RR, deletado: false,
                 lead: { id: { gt: BigInt(0) } },
                 ...(Object.keys(dateFilter ?? {}).length > 0 && { dataAgendada: dateFilter }) },
        select: { statusId: true, dataAgendada: true },
      }),
      this.prisma.won.findMany({
        where: { closerId: closerBigId, deletado: false,
                 ...(Object.keys(dateFilter ?? {}).length > 0 && { createdAt: dateFilter }) },
        select: { valor: true, createdAt: true },
      }),
    ]);

    const calcPeriodo = (
      rrRows: { statusId: bigint | null }[],
      wonRows: { valor: { toString(): string } | null }[],
    ) => {
      const rr = rrRows.length;
      const won = wonRows.length;
      const valorTotal = wonRows
        .reduce((sum, w) => sum + (w.valor ? parseFloat(w.valor.toString()) : 0), 0)
        .toFixed(2);
      return { rr, won, valorTotal, taxaWon: pct(won, rr) };
    };

    // Histórico mensal (pelo período dos RRs)
    const historicoMap = new Map<string, { rr: number; won: number; valor: number }>();
    for (const r of periodoRR) {
      const mes = toYM(r.dataAgendada);
      const e = historicoMap.get(mes) ?? { rr: 0, won: 0, valor: 0 };
      historicoMap.set(mes, { ...e, rr: e.rr + 1 });
    }
    for (const w of periodoWon) {
      if (!w.createdAt) continue;
      const mes = toYM(w.createdAt);
      const e = historicoMap.get(mes) ?? { rr: 0, won: 0, valor: 0 };
      historicoMap.set(mes, {
        ...e,
        won: e.won + 1,
        valor: e.valor + (w.valor ? parseFloat(w.valor.toString()) : 0),
      });
    }

    const historicoMensal = [...historicoMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mes, v]) => ({
        mes,
        rr: v.rr,
        won: v.won,
        valorTotal: v.valor.toFixed(2),
      }));

    return {
      usuario: {
        id: (usuario?.id ?? closerBigId).toString(),
        nome: usuario?.nome ?? null,
        email: usuario?.email ?? null,
        fotoUrl: usuario?.fotoUrl ?? null,
      },
      mesAtual: calcPeriodo(mesRR, mesWon),
      periodo: calcPeriodo(periodoRR, periodoWon),
      historicoMensal,
    };
  }

  // ─── Closer Gerencial ────────────────────────────────────────────────

  async closerGerencial(query: MetricsQuery): Promise<CloserGerencialMetrics> {
    const dateFilter = {
      ...(query.startDate && { gte: new Date(query.startDate) }),
      ...(query.endDate && { lte: new Date(query.endDate) }),
    };

    const [allRR, allWon] = await Promise.all([
      this.prisma.reuniao.findMany({
        where: {
          statusId: STATUS_RR,
          deletado: false,
          lead: { id: { gt: BigInt(0) } },
          closerId: { not: null },
          ...(Object.keys(dateFilter ?? {}).length > 0 && { dataAgendada: dateFilter }),
        },
        select: {
          closerId: true,
          closer: { select: { nome: true } },
        },
      }),
      this.prisma.won.findMany({
        where: {
          deletado: false,
          closerId: { not: null },
          ...(Object.keys(dateFilter ?? {}).length > 0 && { createdAt: dateFilter }),
        },
        select: {
          closerId: true,
          closer: { select: { nome: true } },
          valor: true,
        },
      }),
    ]);

    const byCloser = new Map<string, { nome: string | null; rr: number; won: number; valor: number }>();

    for (const r of allRR) {
      if (!r.closerId) continue;
      const key = r.closerId.toString();
      const e = byCloser.get(key) ?? { nome: r.closer?.nome ?? null, rr: 0, won: 0, valor: 0 };
      byCloser.set(key, { ...e, rr: e.rr + 1 });
    }

    for (const w of allWon) {
      if (!w.closerId) continue;
      const key = w.closerId.toString();
      const e = byCloser.get(key) ?? { nome: w.closer?.nome ?? null, rr: 0, won: 0, valor: 0 };
      byCloser.set(key, {
        ...e,
        won: e.won + 1,
        valor: e.valor + (w.valor ? parseFloat(w.valor.toString()) : 0),
      });
    }

    const porCloser = [...byCloser.entries()].map(([closerId, v]) => ({
      closerId,
      closerNome: v.nome,
      rr: v.rr,
      won: v.won,
      valorTotal: v.valor.toFixed(2),
      taxaWon: pct(v.won, v.rr),
    }));

    const totalRR = porCloser.reduce((s, c) => s + c.rr, 0);
    const totalWon = porCloser.reduce((s, c) => s + c.won, 0);
    const totalValor = porCloser.reduce((s, c) => s + parseFloat(c.valorTotal), 0).toFixed(2);

    return {
      totalRR,
      totalWon,
      valorTotal: totalValor,
      taxaWon: pct(totalWon, totalRR),
      porCloser,
    };
  }
}
