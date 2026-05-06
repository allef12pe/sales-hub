import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { CreateFeriado, Feriado, ListFeriadosQuery, UpdateFeriado } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

/**
 * Cliente Prisma com model `feriado`. O cast pra `any` é necessário enquanto o
 * client local não foi regenerado (servidor dev trava o DLL no Windows). CI roda
 * `prisma generate` no Dockerfile builder, então em produção tipos são corretos.
 * Pra remover o cast: pare o servidor + `pnpm exec prisma generate` em apps/api.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PrismaWithFeriado = PrismaService & { feriado: any };

interface FeriadoRow {
  data: Date;
  descricao: string;
  tipo: string;
  createdAt: Date | null;
}

@Injectable()
export class FeriadosService {
  constructor(private readonly prisma: PrismaService) {}

  private serialize(row: FeriadoRow): Feriado {
    return {
      data: row.data.toISOString().slice(0, 10),
      descricao: row.descricao,
      tipo: row.tipo as Feriado["tipo"],
      createdAt: row.createdAt?.toISOString() ?? null,
    };
  }

  /** Constrói data range a partir de filtros ano/mes (ambos opcionais). */
  private buildDateRange(ano?: string, mes?: string): { gte: Date; lte: Date } | undefined {
    if (!ano && !mes) return undefined;
    if (ano && !mes) {
      return { gte: new Date(`${ano}-01-01`), lte: new Date(`${ano}-12-31`) };
    }
    if (ano && mes) {
      const m = mes.padStart(2, "0");
      const start = new Date(`${ano}-${m}-01`);
      const end = new Date(Number(ano), Number(mes), 0); // dia 0 do mês seguinte = último dia
      return { gte: start, lte: end };
    }
    // Apenas mês — assume ano corrente
    const ynow = new Date().getFullYear();
    const m = mes!.padStart(2, "0");
    const start = new Date(`${ynow}-${m}-01`);
    const end = new Date(ynow, Number(mes), 0);
    return { gte: start, lte: end };
  }

  // ── List ────────────────────────────────────────────────────────────

  async list(q: ListFeriadosQuery): Promise<Feriado[]> {
    type Where = {
      tipo?: string;
      data?: { gte: Date; lte: Date };
      descricao?: { contains: string; mode: "insensitive" };
    };
    const where: Where = {};
    if (q.tipo) where.tipo = q.tipo;
    const range = this.buildDateRange(q.ano, q.mes);
    if (range) where.data = range;
    if (q.busca) where.descricao = { contains: q.busca, mode: "insensitive" };

    const rows = await (this.prisma as PrismaWithFeriado).feriado.findMany({
      where,
      orderBy: [{ data: "asc" }],
    });
    return rows.map((r: FeriadoRow) => this.serialize(r));
  }

  // ── Create ──────────────────────────────────────────────────────────

  async create(data: CreateFeriado): Promise<Feriado> {
    const existing = await (this.prisma as PrismaWithFeriado).feriado.findUnique({
      where: { data: new Date(data.data) },
    });
    if (existing) {
      throw new ConflictException(`Já existe feriado cadastrado em ${data.data}`);
    }

    const row = await (this.prisma as PrismaWithFeriado).feriado.create({
      data: {
        data: new Date(data.data),
        descricao: data.descricao,
        tipo: data.tipo ?? "nacional",
      },
    });
    return this.serialize(row as FeriadoRow);
  }

  // ── Update ──────────────────────────────────────────────────────────

  async update(originalData: string, payload: UpdateFeriado): Promise<Feriado> {
    const originalKey = new Date(originalData);
    const existing = await (this.prisma as PrismaWithFeriado).feriado.findUnique({ where: { data: originalKey } });
    if (!existing) throw new NotFoundException(`Feriado em ${originalData} não encontrado`);

    // Se mudou a data (PK), faz delete + create dentro de transação
    if (payload.novaData && payload.novaData !== originalData) {
      const novaKey = new Date(payload.novaData);
      const conflict = await (this.prisma as PrismaWithFeriado).feriado.findUnique({ where: { data: novaKey } });
      if (conflict) {
        throw new ConflictException(`Já existe feriado em ${payload.novaData}`);
      }

      const result = await this.prisma.$transaction(async (tx) => {
        await tx.feriado.delete({ where: { data: originalKey } });
        return tx.feriado.create({
          data: {
            data: novaKey,
            descricao: payload.descricao ?? existing.descricao,
            tipo: payload.tipo ?? existing.tipo,
          },
        });
      });
      return this.serialize(result as FeriadoRow);
    }

    // Update simples (sem mudar PK)
    const row = await (this.prisma as PrismaWithFeriado).feriado.update({
      where: { data: originalKey },
      data: {
        descricao: payload.descricao ?? undefined,
        tipo: payload.tipo ?? undefined,
      },
    });
    return this.serialize(row as FeriadoRow);
  }

  // ── Remove ──────────────────────────────────────────────────────────

  async remove(data: string): Promise<{ ok: true }> {
    const key = new Date(data);
    const existing = await (this.prisma as PrismaWithFeriado).feriado.findUnique({ where: { data: key } });
    if (!existing) throw new NotFoundException(`Feriado em ${data} não encontrado`);
    await (this.prisma as PrismaWithFeriado).feriado.delete({ where: { data: key } });
    return { ok: true };
  }
}
