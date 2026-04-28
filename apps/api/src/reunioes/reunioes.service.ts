import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import {
  type ReuniaoSummary,
  type ReuniaoDetail,
  type ListReunioesQuery,
  type ListReunioesResponse,
  type UpdateReuniao,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ─── Include tipado ────────────────────────────────────────────────────────

const reuniaoInclude = {
  lead: { select: { nome: true, email: true, empresa: true } },
  sdr: { select: { nome: true } },
  closer: { select: { nome: true } },
} satisfies Prisma.ReuniaoInclude;

type ReuniaoWithRelations = Prisma.ReuniaoGetPayload<{
  include: typeof reuniaoInclude;
}>;

@Injectable()
export class ReunioesService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Listagem paginada ─────────────────────────────────────────────────

  async findMany(query: ListReunioesQuery): Promise<ListReunioesResponse> {
    const { page, pageSize, search, statusId, startDate, endDate, closerId, sdrId, source } = query;

    const where: Prisma.ReuniaoWhereInput = {
      deletado: false,
      // Garante que o lead ainda existe no banco (evita FK órfã que quebra o JOIN)
      lead: { id: { gt: BigInt(0) }, ...(source ? { source } : {}) },
      ...(search && {
        OR: [
          { lead: { nome: { contains: search, mode: "insensitive" } } },
          { lead: { email: { contains: search, mode: "insensitive" } } },
          { lead: { empresa: { contains: search, mode: "insensitive" } } },
        ],
      }),
      ...(statusId && { statusId: BigInt(statusId) }),
      ...(closerId && { closerId: BigInt(closerId) }),
      ...(sdrId && { sdrId: BigInt(sdrId) }),
      ...(startDate || endDate
        ? {
            dataAgendada: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}),
    };

    const [total, reunioes] = await Promise.all([
      this.prisma.reuniao.count({ where }),
      this.prisma.reuniao.findMany({
        where,
        include: reuniaoInclude,
        orderBy: { dataAgendada: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      data: reunioes.map((r) => this.toSummary(r)),
      page,
      pageSize,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / pageSize),
    };
  }

  // ─── Detalhe por ID ────────────────────────────────────────────────────

  async findById(id: string): Promise<ReuniaoDetail> {
    const reuniao = await this.prisma.reuniao.findFirst({
      where: { id: BigInt(id), deletado: false, lead: { id: { gt: BigInt(0) } } },
      include: reuniaoInclude,
    });

    if (!reuniao) {
      throw new NotFoundException(`Reunião #${id} não encontrada`);
    }

    return this.toDetail(reuniao);
  }

  // ─── Atualizar reunião ─────────────────────────────────────────────────

  async updateById(id: string, dto: UpdateReuniao): Promise<ReuniaoDetail> {
    const exists = await this.prisma.reuniao.findFirst({
      where: { id: BigInt(id), deletado: false, lead: { id: { gt: BigInt(0) } } },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException(`Reunião #${id} não encontrada`);
    }

    const updated = await this.prisma.reuniao.update({
      where: { id: BigInt(id) },
      data: {
        ...(dto.statusId !== undefined && { statusId: BigInt(dto.statusId) }),
        ...(dto.resultado !== undefined && { resultado: dto.resultado }),
        ...(dto.observacoes !== undefined && { observacoes: dto.observacoes }),
        ...(dto.dataRealizada !== undefined && {
          dataRealizada: dto.dataRealizada ? new Date(dto.dataRealizada) : null,
        }),
        ...(dto.linkGravacao !== undefined && { linkGravacao: dto.linkGravacao }),
        ...(dto.linkTranscricao !== undefined && { linkTranscricao: dto.linkTranscricao }),
      },
      include: reuniaoInclude,
    });

    return this.toDetail(updated);
  }

  // ─── Mappers privados ──────────────────────────────────────────────────

  private toSummary(r: ReuniaoWithRelations): ReuniaoSummary {
    return {
      id: r.id.toString(),
      dataAgendada: r.dataAgendada.toISOString(),
      dataFinalAgendada: r.dataFinalAgendada?.toISOString() ?? null,
      dataRealizada: r.dataRealizada?.toISOString() ?? null,
      resultado: r.resultado,
      observacoes: r.observacoes,
      statusId: r.statusId?.toString() ?? null,
      linkReuniao: r.linkReuniao,
      leadNumber: r.leadNumber?.toString() ?? null,
      duracao: r.duracao ? Number(r.duracao) : null,
      leadNome: r.lead?.nome ?? null,
      leadEmail: r.lead?.email ?? null,
      leadEmpresa: r.lead?.empresa ?? null,
      closerNome: r.closer?.nome ?? null,
      sdrNome: r.sdr?.nome ?? null,
      createdAt: (r.createdAt ?? new Date()).toISOString(),
      updatedAt: r.updatedAt?.toISOString() ?? null,
    };
  }

  private toDetail(r: ReuniaoWithRelations): ReuniaoDetail {
    return {
      ...this.toSummary(r),
      leadId: r.leadId.toString(),
      closerId: r.closerId?.toString() ?? null,
      sdrId: r.sdrId?.toString() ?? null,
      creatorId: r.creatorId?.toString() ?? null,
      linkGravacao: r.linkGravacao,
      linkTranscricao: r.linkTranscricao,
    };
  }
}
