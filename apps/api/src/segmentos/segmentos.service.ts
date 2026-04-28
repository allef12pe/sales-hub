import { Injectable, NotFoundException } from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";
import type { UpsertSegmento } from "@sales-hub/contracts";

// ── Row types ─────────────────────────────────────────────────────────────────

interface SegmentoRow {
  id: bigint;
  nome: string;
  descricao: string | null;
  entidade_tipo: string;
  ativo: boolean;
}

interface GrupoRow {
  id: bigint;
  segmento_id: bigint;
  ordem: number;
}

interface CondicaoRow {
  id: bigint;
  grupo_id: bigint;
  atributo_id: bigint;
  operador: string;
  valor: string;
}

interface AtributoRow {
  id: bigint;
  code: string;
  label: string;
  entidade_tipo: string;
  dado_tipo: string;
  operadores: string[];
  opcoes: { valor: string; label: string }[] | null;
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class SegmentosService {
  constructor(private readonly prisma: PrismaService) {}

  // ── List ──────────────────────────────────────────────────────────────────

  async list() {
    const rows = await this.prisma.$queryRaw<SegmentoRow[]>`
      SELECT id, nome, descricao, entidade_tipo, ativo
      FROM analytics.segmentos
      ORDER BY nome
    `;
    return { data: rows.map((r) => this.serializeSegmento(r)) };
  }

  // ── Detail ────────────────────────────────────────────────────────────────

  async findOne(id: string) {
    const rows = await this.prisma.$queryRaw<SegmentoRow[]>`
      SELECT id, nome, descricao, entidade_tipo, ativo
      FROM analytics.segmentos
      WHERE id = ${BigInt(id)}
    `;
    if (rows.length === 0) throw new NotFoundException(`Segmento #${id} não encontrado`);

    const grupos = await this.loadGruposComCondicoes(BigInt(id));

    return { ...this.serializeSegmento(rows[0]!), grupos };
  }

  // ── Create ────────────────────────────────────────────────────────────────

  async create(dto: UpsertSegmento) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<SegmentoRow[]>`
        INSERT INTO analytics.segmentos (nome, descricao, entidade_tipo, ativo)
        VALUES (${dto.nome}, ${dto.descricao ?? null}, ${dto.entidadeTipo}, ${dto.ativo ?? true})
        RETURNING id, nome, descricao, entidade_tipo, ativo
      `;
      const segmento = rows[0]!;
      const grupos = await this.saveGrupos(tx, segmento.id, dto.grupos ?? []);
      return { ...this.serializeSegmento(segmento), grupos };
    });
  }

  // ── Update ────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpsertSegmento) {
    const bid = BigInt(id);

    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<SegmentoRow[]>`
        UPDATE analytics.segmentos
        SET nome = ${dto.nome},
            descricao = ${dto.descricao ?? null},
            entidade_tipo = ${dto.entidadeTipo},
            ativo = ${dto.ativo ?? true}
        WHERE id = ${bid}
        RETURNING id, nome, descricao, entidade_tipo, ativo
      `;
      if (rows.length === 0) throw new NotFoundException(`Segmento #${id} não encontrado`);
      const segmento = rows[0]!;

      // Delete existing grupos + condicoes (cascade expected, but explicit for safety)
      await tx.$executeRaw`
        DELETE FROM analytics.segmento_condicoes
        WHERE grupo_id IN (
          SELECT id FROM analytics.segmento_grupos WHERE segmento_id = ${bid}
        )
      `;
      await tx.$executeRaw`
        DELETE FROM analytics.segmento_grupos WHERE segmento_id = ${bid}
      `;

      const grupos = await this.saveGrupos(tx, segmento.id, dto.grupos ?? []);
      return { ...this.serializeSegmento(segmento), grupos };
    });
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  async remove(id: string) {
    const bid = BigInt(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        DELETE FROM analytics.segmento_condicoes
        WHERE grupo_id IN (
          SELECT id FROM analytics.segmento_grupos WHERE segmento_id = ${bid}
        )
      `;
      await tx.$executeRaw`DELETE FROM analytics.segmento_grupos WHERE segmento_id = ${bid}`;
      await tx.$executeRaw`DELETE FROM analytics.segmentos WHERE id = ${bid}`;
    });
  }

  // ── Atributos ─────────────────────────────────────────────────────────────

  async listAtributos(tipo: string) {
    const rows = await this.prisma.$queryRaw<AtributoRow[]>`
      SELECT id, code, label, entidade_tipo, dado_tipo, operadores, opcoes
      FROM analytics.entidade_atributos
      WHERE entidade_tipo = ${tipo}
      ORDER BY label
    `;
    return {
      data: rows.map((r) => ({
        id: r.id.toString(),
        code: r.code,
        label: r.label,
        dadoTipo: r.dado_tipo,
        operadores: r.operadores,
        opcoes: r.opcoes,
      })),
    };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private serializeSegmento(r: SegmentoRow) {
    return {
      id: r.id.toString(),
      nome: r.nome,
      descricao: r.descricao,
      entidadeTipo: r.entidade_tipo,
      ativo: r.ativo,
    };
  }

  private async loadGruposComCondicoes(segmentoId: bigint) {
    const grupos = await this.prisma.$queryRaw<GrupoRow[]>`
      SELECT id, segmento_id, ordem
      FROM analytics.segmento_grupos
      WHERE segmento_id = ${segmentoId}
      ORDER BY ordem
    `;

    const result: { ordem: number; condicoes: { atributoId: string; operador: string; valor: string }[] }[] = [];
    for (const g of grupos) {
      const condicoes = await this.prisma.$queryRaw<CondicaoRow[]>`
        SELECT id, grupo_id, atributo_id, operador, valor
        FROM analytics.segmento_condicoes
        WHERE grupo_id = ${g.id}
        ORDER BY id
      `;
      result.push({
        ordem: g.ordem,
        condicoes: condicoes.map((c) => ({
          atributoId: c.atributo_id.toString(),
          operador: c.operador,
          valor: c.valor,
        })),
      });
    }
    return result;
  }

  private async saveGrupos(
    tx: Parameters<Parameters<typeof this.prisma.$transaction>[0]>[0],
    segmentoId: bigint,
    grupos: { ordem: number; condicoes: { atributoId: string; operador: string; valor: string }[] }[],
  ) {
    const result: { ordem: number; condicoes: { atributoId: string; operador: string; valor: string }[] }[] = [];

    for (const grupo of grupos) {
      const grupoRows = await tx.$queryRaw<GrupoRow[]>`
        INSERT INTO analytics.segmento_grupos (segmento_id, ordem)
        VALUES (${segmentoId}, ${grupo.ordem})
        RETURNING id, segmento_id, ordem
      `;
      const grupoId = grupoRows[0]!.id;

      const condicoesSaved: { atributoId: string; operador: string; valor: string }[] = [];
      for (const c of grupo.condicoes) {
        await tx.$executeRaw`
          INSERT INTO analytics.segmento_condicoes (grupo_id, atributo_id, operador, valor)
          VALUES (${grupoId}, ${BigInt(c.atributoId)}, ${c.operador}, ${c.valor})
        `;
        condicoesSaved.push({ atributoId: c.atributoId, operador: c.operador, valor: c.valor });
      }

      result.push({ ordem: grupo.ordem, condicoes: condicoesSaved });
    }

    return result;
  }
}
