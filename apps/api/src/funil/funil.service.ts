import { Injectable } from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ── Row types ─────────────────────────────────────────────────────────────────

interface LeadStatusRow {
  id: bigint;
  status: string;
  ordem: number;
  descricao: string | null;
}

interface ReuniaoStatusRow {
  id: bigint;
  label: string;
  ordem: number;
}

interface WonStatusRow {
  id: bigint;
  nome: string;
  ordem: number;
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class FunilService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Lead statuses ──────────────────────────────────────────────────────────

  async listLeadStatuses() {
    const rows = await this.prisma.$queryRaw<LeadStatusRow[]>`
      SELECT id, status, ordem, descricao
      FROM analytics.lead_status
      ORDER BY ordem ASC
    `;
    return { data: rows.map((r) => this.serializeLeadStatus(r)) };
  }

  async createLeadStatus(nome: string, descricao?: string | null) {
    const maxRow = await this.prisma.$queryRaw<{ max_ordem: number }[]>`
      SELECT COALESCE(MAX(ordem), 0) AS max_ordem FROM analytics.lead_status
    `;
    const nextOrdem = (maxRow[0]?.max_ordem ?? 0) + 1;
    const rows = await this.prisma.$queryRaw<LeadStatusRow[]>`
      INSERT INTO analytics.lead_status (status, ordem, descricao)
      VALUES (${nome}, ${nextOrdem}, ${descricao ?? null})
      RETURNING id, status, ordem, descricao
    `;
    return this.serializeLeadStatus(rows[0]!);
  }

  async updateLeadStatus(id: string, nome: string, descricao?: string | null) {
    const rows = await this.prisma.$queryRaw<LeadStatusRow[]>`
      UPDATE analytics.lead_status
      SET status = ${nome}, descricao = ${descricao ?? null}
      WHERE id = ${BigInt(id)}
      RETURNING id, status, ordem, descricao
    `;
    return this.serializeLeadStatus(rows[0]!);
  }

  async deleteLeadStatus(id: string) {
    await this.prisma.$executeRaw`
      DELETE FROM analytics.lead_status WHERE id = ${BigInt(id)}
    `;
  }

  async reorderLeadStatuses(ids: string[]) {
    await this.prisma.$transaction(async (tx) => {
      let ordem = 1;
      for (const id of ids) {
        await tx.$executeRaw`
          UPDATE analytics.lead_status SET ordem = ${ordem} WHERE id = ${BigInt(id)}
        `;
        ordem++;
      }
    });
  }

  private serializeLeadStatus(r: LeadStatusRow) {
    return { id: r.id.toString(), status: r.status, ordem: r.ordem, descricao: r.descricao };
  }

  // ── Reuniao statuses ───────────────────────────────────────────────────────

  async listReuniaoStatuses() {
    const rows = await this.prisma.$queryRaw<ReuniaoStatusRow[]>`
      SELECT id, label, ordem
      FROM analytics.reuniao_status
      ORDER BY ordem ASC
    `;
    return { data: rows.map((r) => this.serializeReuniaoStatus(r)) };
  }

  async createReuniaoStatus(label: string) {
    const maxRow = await this.prisma.$queryRaw<{ max_ordem: number }[]>`
      SELECT COALESCE(MAX(ordem), 0) AS max_ordem FROM analytics.reuniao_status
    `;
    const nextOrdem = (maxRow[0]?.max_ordem ?? 0) + 1;
    const rows = await this.prisma.$queryRaw<ReuniaoStatusRow[]>`
      INSERT INTO analytics.reuniao_status (label, ordem)
      VALUES (${label}, ${nextOrdem})
      RETURNING id, label, ordem
    `;
    return this.serializeReuniaoStatus(rows[0]!);
  }

  async updateReuniaoStatus(id: string, label: string) {
    const rows = await this.prisma.$queryRaw<ReuniaoStatusRow[]>`
      UPDATE analytics.reuniao_status
      SET label = ${label}
      WHERE id = ${BigInt(id)}
      RETURNING id, label, ordem
    `;
    return this.serializeReuniaoStatus(rows[0]!);
  }

  async deleteReuniaoStatus(id: string) {
    await this.prisma.$executeRaw`
      DELETE FROM analytics.reuniao_status WHERE id = ${BigInt(id)}
    `;
  }

  async reorderReuniaoStatuses(ids: string[]) {
    await this.prisma.$transaction(async (tx) => {
      let ordem = 1;
      for (const id of ids) {
        await tx.$executeRaw`
          UPDATE analytics.reuniao_status SET ordem = ${ordem} WHERE id = ${BigInt(id)}
        `;
        ordem++;
      }
    });
  }

  private serializeReuniaoStatus(r: ReuniaoStatusRow) {
    return { id: r.id.toString(), label: r.label, ordem: r.ordem };
  }

  // ── Won statuses ───────────────────────────────────────────────────────────

  async listWonStatuses() {
    const rows = await this.prisma.$queryRaw<WonStatusRow[]>`
      SELECT id, nome, ordem
      FROM analytics.wons_status
      ORDER BY ordem ASC
    `;
    return { data: rows.map((r) => this.serializeWonStatus(r)) };
  }

  async createWonStatus(nome: string) {
    const maxRow = await this.prisma.$queryRaw<{ max_ordem: number }[]>`
      SELECT COALESCE(MAX(ordem), 0) AS max_ordem FROM analytics.wons_status
    `;
    const nextOrdem = (maxRow[0]?.max_ordem ?? 0) + 1;
    const rows = await this.prisma.$queryRaw<WonStatusRow[]>`
      INSERT INTO analytics.wons_status (nome, ordem)
      VALUES (${nome}, ${nextOrdem})
      RETURNING id, nome, ordem
    `;
    return this.serializeWonStatus(rows[0]!);
  }

  async updateWonStatus(id: string, nome: string) {
    const rows = await this.prisma.$queryRaw<WonStatusRow[]>`
      UPDATE analytics.wons_status
      SET nome = ${nome}
      WHERE id = ${BigInt(id)}
      RETURNING id, nome, ordem
    `;
    return this.serializeWonStatus(rows[0]!);
  }

  async deleteWonStatus(id: string) {
    await this.prisma.$executeRaw`
      DELETE FROM analytics.wons_status WHERE id = ${BigInt(id)}
    `;
  }

  async reorderWonStatuses(ids: string[]) {
    await this.prisma.$transaction(async (tx) => {
      let ordem = 1;
      for (const id of ids) {
        await tx.$executeRaw`
          UPDATE analytics.wons_status SET ordem = ${ordem} WHERE id = ${BigInt(id)}
        `;
        ordem++;
      }
    });
  }

  private serializeWonStatus(r: WonStatusRow) {
    return { id: r.id.toString(), nome: r.nome, ordem: r.ordem };
  }
}
