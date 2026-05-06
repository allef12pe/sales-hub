import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { CreateMeta, ListMetasQuery, Meta as MetaContract, UpdateMeta } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

/**
 * Cast pra contornar cache do Prisma client local que ainda não conhece a coluna
 * `nivel` (DLL travado no Windows). CI roda `prisma generate` no Dockerfile builder.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MetaCreateData = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MetaUpdateData = any;

interface MetaRow {
  id: bigint;
  granularidade: string;
  metrica: string;
  usuarioId: bigint | null;
  timeId: bigint | null;
  roleId: bigint | null;
  periodoInicio: Date;
  periodoFim: Date;
  valor: { toString(): string };
  ativo: boolean;
  nivel?: number;
  /**
   * Coluna GENERATED ALWAYS no Postgres — populada pelo SELECT.
   * Opcional aqui só pra cobrir cache do Prisma client antes do `prisma generate`.
   * O `serialize` cai no fallback se vier ausente.
   */
  escopo?: string | null;
  createdAt: Date;
  updatedAt: Date;
  usuario?: { nome: string | null } | null;
  time?: { nome: string | null } | null;
  role?: { nome: string } | null;
}

type EscopoValue = MetaContract["escopo"];

@Injectable()
export class MetasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Fallback caso a coluna generated venha null (não deve acontecer com a CHECK do DB). */
  private fallbackEscopo(
    usuarioId: bigint | null,
    timeId: bigint | null,
    roleId: bigint | null,
  ): EscopoValue {
    if (usuarioId != null) return "individual";
    if (timeId != null) return "time";
    if (roleId != null) return "role";
    return "global";
  }

  /** Valida que o payload tem no máximo 1 escopo (individual XOR time XOR role) ou nenhum (global). */
  private validateScope(usuarioId: unknown, timeId: unknown, roleId: unknown) {
    const filled = [usuarioId, timeId, roleId].filter((v) => v != null && v !== "").length;
    if (filled > 1) {
      throw new BadRequestException(
        "Defina apenas um escopo: usuarioId OU timeId OU roleId (deixe os outros nulos). Se nenhum, a meta é global.",
      );
    }
  }

  private serialize(row: MetaRow): MetaContract {
    return {
      id: row.id.toString(),
      granularidade: row.granularidade as MetaContract["granularidade"],
      metrica: row.metrica,
      usuarioId: row.usuarioId?.toString() ?? null,
      timeId: row.timeId?.toString() ?? null,
      roleId: row.roleId?.toString() ?? null,
      periodoInicio: row.periodoInicio.toISOString().slice(0, 10),
      periodoFim: row.periodoFim.toISOString().slice(0, 10),
      valor: Number(row.valor.toString()),
      ativo: row.ativo,
      nivel: row.nivel ?? 1,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      usuarioNome: row.usuario?.nome ?? null,
      timeNome: row.time?.nome ?? null,
      roleNome: row.role?.nome ?? null,
      escopo: (row.escopo as EscopoValue | null)
        ?? this.fallbackEscopo(row.usuarioId, row.timeId, row.roleId),
    };
  }

  async list(q: ListMetasQuery): Promise<MetaContract[]> {
    type Where = {
      metrica?: string;
      granularidade?: string;
      ativo?: boolean;
      nivel?: number;
      escopo?: string;
      usuarioId?: bigint;
      timeId?: bigint;
      roleId?: bigint;
      periodoInicio?: { lte: Date };
      periodoFim?: { gte: Date };
    };
    const where: Where = {};

    if (q.metrica) where.metrica = q.metrica;
    if (q.granularidade) where.granularidade = q.granularidade;
    if (q.ativo === "true") where.ativo = true;
    else if (q.ativo === "false") where.ativo = false;
    if (q.nivel) where.nivel = Number(q.nivel);

    if (q.usuarioId) where.usuarioId = BigInt(q.usuarioId);
    if (q.timeId) where.timeId = BigInt(q.timeId);
    if (q.roleId) where.roleId = BigInt(q.roleId);

    // Filtro de escopo agora usa a coluna GENERATED diretamente — sem condição composta.
    // Aplica apenas se nenhum ID específico foi passado (ID já restringe escopo).
    if (q.escopo && !q.usuarioId && !q.timeId && !q.roleId) {
      where.escopo = q.escopo;
    }

    if (q.periodoInicio) where.periodoFim = { gte: new Date(q.periodoInicio) };
    if (q.periodoFim) where.periodoInicio = { lte: new Date(q.periodoFim) };

    const rows = await this.prisma.meta.findMany({
      where,
      include: {
        usuario: { select: { nome: true } },
        time: { select: { nome: true } },
        role: { select: { nome: true } },
      },
      orderBy: [{ ativo: "desc" }, { periodoInicio: "desc" }, { metrica: "asc" }],
    });
    return rows.map((r) => this.serialize(r as MetaRow));
  }

  async create(data: CreateMeta): Promise<MetaContract> {
    this.validateScope(data.usuarioId, data.timeId, data.roleId);

    if (data.periodoFim < data.periodoInicio) {
      throw new BadRequestException("periodoFim deve ser >= periodoInicio");
    }

    try {
      const createData: MetaCreateData = {
        granularidade: data.granularidade,
        metrica: data.metrica,
        usuarioId: data.usuarioId ? BigInt(data.usuarioId) : null,
        timeId: data.timeId ? BigInt(data.timeId) : null,
        roleId: data.roleId ? BigInt(data.roleId) : null,
        periodoInicio: new Date(data.periodoInicio),
        periodoFim: new Date(data.periodoFim),
        valor: data.valor,
        ativo: data.ativo ?? true,
        nivel: data.nivel ?? 1,
      };
      const row = await this.prisma.meta.create({
        data: createData,
        include: {
          usuario: { select: { nome: true } },
          time: { select: { nome: true } },
          role: { select: { nome: true } },
        },
      });
      return this.serialize(row as MetaRow);
    } catch (err: unknown) {
      // P2002: unique constraint violation
      if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2002") {
        throw new ConflictException(
          "Já existe meta para este escopo + métrica + granularidade + nível + período. Edite a existente.",
        );
      }
      throw err;
    }
  }

  async update(id: string, data: UpdateMeta): Promise<MetaContract> {
    const idBig = BigInt(id);
    const existing = await this.prisma.meta.findUnique({ where: { id: idBig } });
    if (!existing) throw new NotFoundException(`Meta ${id} não encontrada`);

    this.validateScope(
      data.usuarioId ?? existing.usuarioId,
      data.timeId ?? existing.timeId,
      data.roleId ?? existing.roleId,
    );

    if (data.periodoInicio && data.periodoFim && data.periodoFim < data.periodoInicio) {
      throw new BadRequestException("periodoFim deve ser >= periodoInicio");
    }

    const updateData: MetaUpdateData = {
      granularidade: data.granularidade ?? undefined,
      metrica: data.metrica ?? undefined,
      usuarioId:
        data.usuarioId === undefined ? undefined : data.usuarioId === null ? null : BigInt(data.usuarioId),
      timeId: data.timeId === undefined ? undefined : data.timeId === null ? null : BigInt(data.timeId),
      roleId: data.roleId === undefined ? undefined : data.roleId === null ? null : BigInt(data.roleId),
      periodoInicio: data.periodoInicio ? new Date(data.periodoInicio) : undefined,
      periodoFim: data.periodoFim ? new Date(data.periodoFim) : undefined,
      valor: data.valor ?? undefined,
      ativo: data.ativo ?? undefined,
      nivel: data.nivel ?? undefined,
      updatedAt: new Date(),
    };
    const row = await this.prisma.meta.update({
      where: { id: idBig },
      data: updateData,
      include: {
        usuario: { select: { nome: true } },
        time: { select: { nome: true } },
        role: { select: { nome: true } },
      },
    });
    return this.serialize(row as MetaRow);
  }

  async remove(id: string): Promise<{ ok: true }> {
    const idBig = BigInt(id);
    const existing = await this.prisma.meta.findUnique({ where: { id: idBig } });
    if (!existing) throw new NotFoundException(`Meta ${id} não encontrada`);
    await this.prisma.meta.delete({ where: { id: idBig } });
    return { ok: true };
  }
}
