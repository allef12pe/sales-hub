import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { CreateTime, TimeAdmin, UpdateTime } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TimesService {
  private readonly logger = new Logger(TimesService.name);

  constructor(private readonly prisma: PrismaService) {}

  private serialize(row: {
    id: bigint;
    nome: string | null;
    nutshellId: bigint | null;
    createdAt: Date;
    updatedAt: Date | null;
    _count?: { membros: number };
  }): TimeAdmin {
    return {
      id: row.id.toString(),
      nome: row.nome,
      nutshellId: row.nutshellId?.toString() ?? null,
      membrosCount: row._count?.membros ?? 0,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt?.toISOString() ?? null,
    };
  }

  async list(): Promise<TimeAdmin[]> {
    const rows = await this.prisma.time.findMany({
      include: { _count: { select: { membros: true } } },
      orderBy: [{ nome: "asc" }],
    });
    return rows.map((r) => this.serialize(r));
  }

  async create(data: CreateTime): Promise<TimeAdmin> {
    // Verifica duplicata por nome (case-insensitive)
    const existing = await this.prisma.time.findFirst({
      where: { nome: { equals: data.nome, mode: "insensitive" } },
    });
    if (existing) {
      throw new ConflictException(`Já existe um time com nome "${data.nome}"`);
    }

    // Schema legado sem default — calcula próximo ID
    const maxId = await this.prisma.time.aggregate({ _max: { id: true } });
    const nextId = (maxId._max.id ?? BigInt(0)) + BigInt(1);

    const row = await this.prisma.time.create({
      data: {
        id: nextId,
        nome: data.nome,
        nutshellId: data.nutshellId ? BigInt(data.nutshellId) : null,
      },
      include: { _count: { select: { membros: true } } },
    });
    return this.serialize(row);
  }

  async update(id: string, data: UpdateTime): Promise<TimeAdmin> {
    const idBig = BigInt(id);
    const existing = await this.prisma.time.findUnique({ where: { id: idBig } });
    if (!existing) throw new NotFoundException(`Time ${id} não encontrado`);

    // Conflito por nome (excluindo o próprio)
    if (data.nome && data.nome !== existing.nome) {
      const dup = await this.prisma.time.findFirst({
        where: { nome: { equals: data.nome, mode: "insensitive" }, id: { not: idBig } },
      });
      if (dup) throw new ConflictException(`Já existe um time com nome "${data.nome}"`);
    }

    const row = await this.prisma.time.update({
      where: { id: idBig },
      data: {
        nome: data.nome ?? undefined,
        nutshellId:
          data.nutshellId === undefined ? undefined : data.nutshellId === null ? null : BigInt(data.nutshellId),
        updatedAt: new Date(),
      },
      include: { _count: { select: { membros: true } } },
    });
    return this.serialize(row);
  }

  /**
   * Atribuição em massa — insere usuários no time, ignorando os que já são membros.
   * Idempotente: chamar 2x com a mesma lista não duplica vínculos.
   * Retorna contadores pra feedback na UI.
   */
  async assignUsuarios(
    timeId: string,
    usuarioIds: string[],
  ): Promise<{ ok: true; total: number; inseridos: number; jaExistiam: number; naoEncontrados: number }> {
    const timeIdBig = BigInt(timeId);
    const time = await this.prisma.time.findUnique({ where: { id: timeIdBig } });
    if (!time) throw new NotFoundException(`Time ${timeId} não encontrado`);

    if (usuarioIds.length === 0) {
      return { ok: true, total: 0, inseridos: 0, jaExistiam: 0, naoEncontrados: 0 };
    }

    const usuarioIdsBig = usuarioIds.map((u) => BigInt(u));

    // 1. Filtra quais usuários existem
    const usuariosValidos = await this.prisma.usuario.findMany({
      where: { id: { in: usuarioIdsBig }, deletado: false },
      select: { id: true },
    });
    const validIdsSet = new Set(usuariosValidos.map((u) => u.id.toString()));
    const naoEncontrados = usuarioIds.length - validIdsSet.size;

    // 2. Filtra quais já são membros
    const existentes = await this.prisma.timeMembro.findMany({
      where: { timeId: timeIdBig, usuarioId: { in: [...validIdsSet].map((s) => BigInt(s)) } },
      select: { usuarioId: true },
    });
    const jaMembrosSet = new Set(existentes.map((m) => m.usuarioId?.toString()).filter(Boolean));

    // 3. Calcula faltantes
    const novos = [...validIdsSet].filter((id) => !jaMembrosSet.has(id));

    // 4. Insere (schema legado sem default — calcula IDs sequenciais)
    if (novos.length > 0) {
      const maxId = await this.prisma.timeMembro.aggregate({ _max: { id: true } });
      let nextId = (maxId._max.id ?? BigInt(0)) + BigInt(1);
      for (const usuarioId of novos) {
        await this.prisma.timeMembro.create({
          data: { id: nextId, timeId: timeIdBig, usuarioId: BigInt(usuarioId) },
        });
        nextId += BigInt(1);
      }
    }

    return {
      ok: true,
      total: usuarioIds.length,
      inseridos: novos.length,
      jaExistiam: jaMembrosSet.size,
      naoEncontrados,
    };
  }

  /**
   * Remoção em massa — desvincula usuários do time. Idempotente: se um usuário
   * não é membro, simplesmente não afeta a contagem (sem erro).
   */
  async removeUsuariosFromTime(
    timeId: string,
    usuarioIds: string[],
  ): Promise<{ ok: true; total: number; removidos: number; naoEramMembros: number }> {
    const timeIdBig = BigInt(timeId);
    const time = await this.prisma.time.findUnique({ where: { id: timeIdBig } });
    if (!time) throw new NotFoundException(`Time ${timeId} não encontrado`);

    if (usuarioIds.length === 0) {
      return { ok: true, total: 0, removidos: 0, naoEramMembros: 0 };
    }

    const usuarioIdsBig = usuarioIds.map((u) => BigInt(u));
    const result = await this.prisma.timeMembro.deleteMany({
      where: { timeId: timeIdBig, usuarioId: { in: usuarioIdsBig } },
    });

    return {
      ok: true,
      total: usuarioIds.length,
      removidos: result.count,
      naoEramMembros: usuarioIds.length - result.count,
    };
  }

  /** Lista IDs dos membros de um time (pra UI filtrar quem pode ser removido). */
  async listMembros(timeId: string): Promise<{ usuarioIds: string[] }> {
    const timeIdBig = BigInt(timeId);
    const membros = await this.prisma.timeMembro.findMany({
      where: { timeId: timeIdBig },
      select: { usuarioId: true },
    });
    return {
      usuarioIds: membros
        .map((m) => m.usuarioId?.toString())
        .filter((s): s is string => s != null),
    };
  }

  async remove(id: string, options: { force?: boolean } = {}): Promise<{ ok: true; membrosRemovidos: number }> {
    const idBig = BigInt(id);
    const existing = await this.prisma.time.findUnique({
      where: { id: idBig },
      include: { _count: { select: { membros: true } } },
    });
    if (!existing) throw new NotFoundException(`Time ${id} não encontrado`);

    const membrosCount = existing._count.membros;
    if (membrosCount > 0 && !options.force) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Time tem ${membrosCount} membro(s). Use force=true para remover junto, ou desvincule os colaboradores antes.`,
        membrosCount,
      });
    }

    // FK time_membros.time_id sem ON DELETE CASCADE → limpa antes
    if (membrosCount > 0) {
      await this.prisma.timeMembro.deleteMany({ where: { timeId: idBig } });
    }
    await this.prisma.time.delete({ where: { id: idBig } });
    return { ok: true, membrosRemovidos: membrosCount };
  }
}
