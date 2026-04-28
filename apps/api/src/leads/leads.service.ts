import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import {
  type LeadDetail,
  type LeadSummary,
  type ListLeadsQuery,
  type ListLeadsResponse,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// Tipo do Lead com os includes usados neste módulo
const leadInclude = {
  status: true,
  etapa: true,
  tags: true,
} satisfies Prisma.LeadInclude;

type LeadWithRelations = Prisma.LeadGetPayload<{ include: typeof leadInclude }>;

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Listagem paginada ─────────────────────────────────────────────────────

  async findMany(query: ListLeadsQuery): Promise<ListLeadsResponse> {
    const { page, pageSize, search, statusId, etapaId, startDate, endDate } =
      query;

    const where: Prisma.LeadWhereInput = {
      deletado: false,
      ...(search && {
        OR: [
          { nome: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { empresa: { contains: search, mode: "insensitive" } },
        ],
      }),
      ...(statusId && { statusId: BigInt(statusId) }),
      ...(etapaId && { etapaId: BigInt(etapaId) }),
      ...(startDate || endDate
        ? {
            createdAt: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}),
    };

    const [total, leads] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.findMany({
        where,
        include: leadInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      data: leads.map((lead) => this.toSummary(lead)),
      page,
      pageSize,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / pageSize),
    };
  }

  // ─── Detalhe por leadNumber ────────────────────────────────────────────────

  async findByLeadNumber(leadNumber: string): Promise<LeadDetail> {
    const lead = await this.prisma.lead.findFirst({
      where: { leadNumber: BigInt(leadNumber), deletado: false },
      include: leadInclude,
    });

    if (!lead) {
      throw new NotFoundException(`Lead #${leadNumber} não encontrado`);
    }

    return this.toDetail(lead);
  }

  // ─── Mappers privados ──────────────────────────────────────────────────────

  private toSummary(lead: LeadWithRelations): LeadSummary {
    return {
      id: lead.id.toString(),
      leadNumber: lead.leadNumber?.toString() ?? null,
      nome: lead.nome,
      email: lead.email,
      telefone: lead.telefone,
      empresa: lead.empresa,
      faturamento: lead.faturamento,
      source: lead.source,
      campaign: lead.campaign,
      possui100k: lead.possui100k,
      sdrName: lead.sdrName,
      status: lead.status
        ? {
            id: lead.status.id.toString(),
            status: lead.status.status,
            ordem: lead.status.ordem,
            descricao: lead.status.descricao,
          }
        : null,
      etapa: lead.etapa
        ? {
            id: lead.etapa.id.toString(),
            nome: lead.etapa.nome,
            ordem: lead.etapa.ordem,
            descricao: lead.etapa.descricao,
          }
        : null,
      tags: lead.tags.map((t) => t.tag),
      createdAt: lead.createdAt.toISOString(),
      updatedAt: lead.updatedAt?.toISOString() ?? null,
    };
  }

  private toDetail(lead: LeadWithRelations): LeadDetail {
    return {
      ...this.toSummary(lead),
      sourceTag: lead.sourceTag,
      pagina: lead.pagina,
      duplicado: lead.duplicado,
      sdrId: lead.sdrId?.toString() ?? null,
      closerId: lead.closerId?.toString() ?? null,
      assigneeId: lead.assigneeId?.toString() ?? null,
      creatorId: lead.creatorId?.toString() ?? null,
    };
  }
}
