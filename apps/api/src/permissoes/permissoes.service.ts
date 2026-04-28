import { Injectable } from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";
import type { BatchPermissoes } from "@sales-hub/contracts";

interface PermissaoRow {
  id: bigint;
  usuario_id: bigint;
  segmento_id: bigint | null;
  time_id: bigint | null;
  role_id: bigint | null;
  escopo: string;
  relacao_tipo: string;
}

interface SegmentoRow {
  id: bigint;
  nome: string;
  descricao: string | null;
  entidade_tipo: string;
  ativo: boolean;
}

@Injectable()
export class PermissoesService {
  constructor(private readonly prisma: PrismaService) {}

  // ── GET permissões por tipo ─────────────────────────────────────────────────

  async listByTipo(permissao: string) {
    const rows = await this.prisma.$queryRaw<PermissaoRow[]>`
      SELECT id, usuario_id, segmento_id, time_id, role_id, escopo, relacao_tipo
      FROM analytics.usuarios_permissoes
      WHERE permissao = ${permissao}
      ORDER BY usuario_id
    `;

    return {
      data: rows.map((r) => ({
        id: r.id.toString(),
        usuarioId: r.usuario_id.toString(),
        segmentoId: r.segmento_id?.toString() ?? null,
        timeId: r.time_id?.toString() ?? null,
        roleId: r.role_id?.toString() ?? null,
        escopo: r.escopo,
        relacaoTipo: r.relacao_tipo,
      })),
    };
  }

  // ── Batch upsert / delete ───────────────────────────────────────────────────

  async batch(dto: BatchPermissoes): Promise<void> {
    const { permissao, upsert, deleteIds } = dto;

    await this.prisma.$transaction(async (tx) => {
      // Deletes
      if (deleteIds.length > 0) {
        const ids = deleteIds.map(BigInt);
        await tx.$executeRaw`
          DELETE FROM analytics.usuarios_permissoes
          WHERE id = ANY(${ids}::bigint[])
        `;
      }

      // Upserts
      for (const item of upsert) {
        const usuarioId = BigInt(item.usuarioId);
        const usuarioAlvoId = item.usuarioAlvoId ? BigInt(item.usuarioAlvoId) : null;
        const timeId = item.timeId ? BigInt(item.timeId) : null;
        const roleId = item.roleId ? BigInt(item.roleId) : null;
        const segmentoId = item.segmentoId ? BigInt(item.segmentoId) : null;
        const escopo = item.escopo ?? "proprio";
        const relacaoTipo = item.relacaoTipo ?? "none";

        await tx.$executeRaw`
          INSERT INTO analytics.usuarios_permissoes
            (usuario_id, permissao, escopo, relacao_tipo, usuario_alvo_id, time_id, role_id, segmento_id)
          VALUES
            (${usuarioId}, ${permissao}, ${escopo}::analytics.permissao_escopo,
             ${relacaoTipo}::analytics.permissao_relacao,
             ${usuarioAlvoId}, ${timeId}, ${roleId}, ${segmentoId})
        `;
      }
    });
  }

  // ── Segmentos ───────────────────────────────────────────────────────────────

  async listSegmentos() {
    const rows = await this.prisma.$queryRaw<SegmentoRow[]>`
      SELECT id, nome, descricao, entidade_tipo, ativo
      FROM analytics.segmentos
      WHERE ativo = true
      ORDER BY nome
    `;

    return {
      data: rows.map((r) => ({
        id: r.id.toString(),
        nome: r.nome,
        descricao: r.descricao,
        entidadeTipo: r.entidade_tipo,
        ativo: r.ativo,
      })),
    };
  }
}
