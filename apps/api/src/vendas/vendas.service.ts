import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import {
  type VendaSummary,
  type VendaDetail,
  type ListVendasQuery,
  type ListVendasResponse,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ─── Include tipado ────────────────────────────────────────────────────────

const wonInclude = {
  lead: { select: { nome: true, empresa: true } },
  sdr: { select: { nome: true } },
  closer: { select: { nome: true } },
} satisfies Prisma.WonInclude;

type WonWithRelations = Prisma.WonGetPayload<{
  include: typeof wonInclude;
}>;

@Injectable()
export class VendasService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Listagem paginada ─────────────────────────────────────────────────

  async findMany(query: ListVendasQuery): Promise<ListVendasResponse> {
    const { page, pageSize, search, startDate, endDate } = query;

    const where: Prisma.WonWhereInput = {
      deletado: false,
      lead: { id: { gt: BigInt(0) } },
      ...(search && {
        OR: [
          { lead: { nome: { contains: search, mode: "insensitive" } } },
          { lead: { empresa: { contains: search, mode: "insensitive" } } },
          { lead: { leadNumber: { not: null } } },
        ],
      }),
      ...(startDate || endDate
        ? {
            dataWon: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}),
    };

    const [total, wons] = await Promise.all([
      this.prisma.won.count({ where }),
      this.prisma.won.findMany({
        where,
        include: wonInclude,
        orderBy: { dataWon: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      data: wons.map((w) => this.toSummary(w)),
      page,
      pageSize,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / pageSize),
    };
  }

  // ─── Detalhe por ID ────────────────────────────────────────────────────

  async findById(id: string): Promise<VendaDetail> {
    const won = await this.prisma.won.findFirst({
      where: { id: BigInt(id), deletado: false, lead: { id: { gt: BigInt(0) } } },
      include: wonInclude,
    });

    if (!won) {
      throw new NotFoundException(`Venda #${id} não encontrada`);
    }

    return this.toDetail(won);
  }

  // ─── Mappers privados ──────────────────────────────────────────────────

  private toSummary(w: WonWithRelations): VendaSummary {
    return {
      id: w.id.toString(),
      dataWon: w.dataWon?.toISOString() ?? null,
      valor: w.valor?.toString() ?? null,
      produto: w.produto,
      sinal: w.sinal,
      leadNumber: w.leadNumber?.toString() ?? null,
      leadNome: w.lead?.nome ?? null,
      leadEmpresa: w.lead?.empresa ?? null,
      closerNome: w.closer?.nome ?? null,
      sdrNome: w.sdr?.nome ?? null,
      createdAt: (w.createdAt ?? new Date()).toISOString(),
      updatedAt: w.updatedAt?.toISOString() ?? null,
    };
  }

  private toDetail(w: WonWithRelations): VendaDetail {
    return {
      ...this.toSummary(w),
      leadId: w.leadId,
      closerId: w.closerId?.toString() ?? null,
      sdrId: w.sdrId?.toString() ?? null,
      creatorId: w.creatorId?.toString() ?? null,
      ownerId: w.ownerId?.toString() ?? null,
      activityNutshellId: w.activityNutshellId,
    };
  }
}
