import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type {
  ReuniaoFeedbackBody,
  ReuniaoFeedbackResponse,
  ListReunioesPendentesResponse,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

// ─── Raw row types ─────────────────────────────────────────────────────────────

interface PendenteRow {
  id: bigint;
  lead_id: bigint;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_nome: string | null;
  sdr_nome: string | null;
  data_agendada: Date;
  data_realizada: Date | null;
  resultado: string | null;
}

interface FeedbackRow {
  id: bigint;
  lead_id: bigint;
  lead_nome: string | null;
  lead_empresa: string | null;
  closer_nome: string | null;
  sdr_nome: string | null;
  data_agendada: Date;
  data_realizada: Date | null;
  resultado: string | null;
  observacoes: string | null;
  // perfil campos
  perfil_id: bigint | null;
  budget: boolean | null;
  authority: boolean | null;
  need: boolean | null;
  timing: boolean | null;
  personalidade: string | null;
  comunicacao: string | null;
  motivacao: string | null;
  gatilhos: string | null;
  duvidas: string | null;
  objecoes: string | null;
  pontos_conexao: string | null;
  concorrentes: string | null;
  expectativas: string | null;
  observacao: string | null;
  ja_importou: boolean | null;
  pesquisou_servicos: boolean | null;
  cargo_empresa: string | null;
  valor_investimento: unknown;
  ramo_atuacao: string | null;
  perfil_negocio: string | null;
}

@Injectable()
export class ReuniaoRealizadaService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── GET /api/reunioes/realizada/pendentes ─────────────────────────────────

  async findPendentes(): Promise<ListReunioesPendentesResponse> {
    const rows = await this.prisma.$queryRaw<PendenteRow[]>(Prisma.sql`
      SELECT
        r.id,
        r.lead_id,
        l.nome          AS lead_nome,
        l.empresa       AS lead_empresa,
        cu.nome         AS closer_nome,
        su.nome         AS sdr_nome,
        r.data_agendada,
        r.data_realizada,
        r.resultado
      FROM analytics.reuniao r
      JOIN analytics.leads_formulario l ON l.id = r.lead_id
      LEFT JOIN analytics.usuarios cu   ON cu.id = r.closer_id
      LEFT JOIN analytics.usuarios su   ON su.id = r.sdr_id
      LEFT JOIN analytics.lead_perfil p ON p.lead_id = r.lead_id AND p.deletado = false
      WHERE r.deletado = false
        AND r.status_id = 2
        AND p.id IS NULL
      ORDER BY r.data_realizada DESC NULLS LAST, r.data_agendada DESC
      LIMIT 100
    `);

    const data = rows.map((r) => ({
      id: r.id.toString(),
      leadId: r.lead_id.toString(),
      leadNome: r.lead_nome,
      leadEmpresa: r.lead_empresa,
      closerNome: r.closer_nome,
      sdrNome: r.sdr_nome,
      dataAgendada: r.data_agendada.toISOString(),
      dataRealizada: r.data_realizada?.toISOString() ?? null,
      resultado: r.resultado,
    }));

    return { data, total: data.length };
  }

  // ─── GET /api/reunioes/:id/feedback ───────────────────────────────────────

  async findFeedback(reuniaoId: string): Promise<ReuniaoFeedbackResponse> {
    const rows = await this.prisma.$queryRaw<FeedbackRow[]>(Prisma.sql`
      SELECT
        r.id,
        r.lead_id,
        l.nome              AS lead_nome,
        l.empresa           AS lead_empresa,
        cu.nome             AS closer_nome,
        su.nome             AS sdr_nome,
        r.data_agendada,
        r.data_realizada,
        r.resultado,
        r.observacoes,
        p.id                AS perfil_id,
        p.budget,
        p.authority,
        p.need,
        p.timing,
        p.personalidade,
        p.comunicacao,
        p.motivacao,
        p.gatilhos,
        p.duvidas,
        p.objecoes,
        p.pontos_conexao,
        p.concorrentes,
        p.expectativas,
        p.observacao,
        p.ja_importou,
        p.pesquisou_servicos,
        p.cargo_empresa,
        p.valor_investimento,
        p.ramo_atuacao,
        p.perfil_negocio
      FROM analytics.reuniao r
      JOIN analytics.leads_formulario l ON l.id = r.lead_id
      LEFT JOIN analytics.usuarios cu   ON cu.id = r.closer_id
      LEFT JOIN analytics.usuarios su   ON su.id = r.sdr_id
      LEFT JOIN analytics.lead_perfil p ON p.lead_id = r.lead_id AND p.deletado = false
      WHERE r.id = ${BigInt(reuniaoId)}
        AND r.deletado = false
    `);

    const row = rows[0];
    if (!row) throw new NotFoundException(`Reunião ${reuniaoId} não encontrada`);

    const hasPerfil = row.perfil_id !== null;

    return {
      reuniaoId: row.id.toString(),
      leadId: row.lead_id.toString(),
      leadNome: row.lead_nome,
      leadEmpresa: row.lead_empresa,
      closerNome: row.closer_nome,
      sdrNome: row.sdr_nome,
      dataAgendada: row.data_agendada.toISOString(),
      dataRealizada: row.data_realizada?.toISOString() ?? null,
      resultado: row.resultado,
      observacoes: row.observacoes,
      perfil: hasPerfil
        ? {
            id: row.perfil_id!.toString(),
            leadId: row.lead_id.toString(),
            budget: row.budget,
            authority: row.authority,
            need: row.need,
            timing: row.timing,
            personalidade: row.personalidade,
            comunicacao: row.comunicacao,
            motivacao: row.motivacao,
            gatilhos: row.gatilhos,
            duvidas: row.duvidas,
            objecoes: row.objecoes,
            pontosConexao: row.pontos_conexao,
            concorrentes: row.concorrentes,
            expectativas: row.expectativas,
            observacao: row.observacao,
            jaImportou: row.ja_importou,
            pesquisouServicos: row.pesquisou_servicos,
            cargoEmpresa: row.cargo_empresa,
            valorInvestimento:
              row.valor_investimento !== null && row.valor_investimento !== undefined
                ? String(row.valor_investimento)
                : null,
            ramoAtuacao: row.ramo_atuacao,
            perfilNegocio: row.perfil_negocio,
          }
        : null,
    };
  }

  // ─── PUT /api/reunioes/:id/feedback ───────────────────────────────────────

  async saveFeedback(reuniaoId: string, body: ReuniaoFeedbackBody): Promise<{ ok: boolean }> {
    // 1. Load reunião to get lead_id + creator_id
    const base = await this.prisma.$queryRaw<{ lead_id: bigint; closer_id: bigint | null }[]>(
      Prisma.sql`
        SELECT lead_id, closer_id
        FROM analytics.reuniao
        WHERE id = ${BigInt(reuniaoId)} AND deletado = false
      `,
    );

    const reuniao = base[0];
    if (!reuniao) throw new NotFoundException(`Reunião ${reuniaoId} não encontrada`);

    const { resultado, observacoes, perfil } = body;

    await this.prisma.$transaction(async (tx) => {
      // 2. Update reunião fields
      if (resultado !== undefined || observacoes !== undefined) {
        await tx.$executeRaw(Prisma.sql`
          UPDATE analytics.reuniao
          SET
            resultado  = COALESCE(${resultado ?? null}, resultado),
            observacoes = COALESCE(${observacoes ?? null}, observacoes),
            updated_at = NOW()
          WHERE id = ${BigInt(reuniaoId)}
        `);
      }

      // 3. Upsert lead_perfil
      if (perfil) {
        const existingRows = await tx.$queryRaw<{ id: bigint }[]>(Prisma.sql`
          SELECT id FROM analytics.lead_perfil
          WHERE lead_id = ${reuniao.lead_id} AND deletado = false
        `);

        const existing = existingRows[0];

        if (existing) {
          await tx.$executeRaw(Prisma.sql`
            UPDATE analytics.lead_perfil SET
              budget            = COALESCE(${perfil.budget ?? null}, budget),
              authority         = COALESCE(${perfil.authority ?? null}, authority),
              need              = COALESCE(${perfil.need ?? null}, need),
              timing            = COALESCE(${perfil.timing ?? null}, timing),
              personalidade     = COALESCE(${perfil.personalidade ?? null}, personalidade),
              comunicacao       = COALESCE(${perfil.comunicacao ?? null}, comunicacao),
              motivacao         = COALESCE(${perfil.motivacao ?? null}, motivacao),
              gatilhos          = COALESCE(${perfil.gatilhos ?? null}, gatilhos),
              duvidas           = COALESCE(${perfil.duvidas ?? null}, duvidas),
              objecoes          = COALESCE(${perfil.objecoes ?? null}, objecoes),
              pontos_conexao    = COALESCE(${perfil.pontosConexao ?? null}, pontos_conexao),
              concorrentes      = COALESCE(${perfil.concorrentes ?? null}, concorrentes),
              expectativas      = COALESCE(${perfil.expectativas ?? null}, expectativas),
              observacao        = COALESCE(${perfil.observacao ?? null}, observacao),
              ja_importou       = COALESCE(${perfil.jaImportou ?? null}, ja_importou),
              pesquisou_servicos = COALESCE(${perfil.pesquisouServicos ?? null}, pesquisou_servicos),
              cargo_empresa     = COALESCE(${perfil.cargoEmpresa ?? null}, cargo_empresa),
              valor_investimento = COALESCE(${perfil.valorInvestimento !== undefined && perfil.valorInvestimento !== null ? new Prisma.Decimal(perfil.valorInvestimento) : null}, valor_investimento),
              ramo_atuacao      = COALESCE(${perfil.ramoAtuacao ?? null}, ramo_atuacao),
              perfil_negocio    = COALESCE(${perfil.perfilNegocio ?? null}, perfil_negocio),
              updated_at        = NOW()
            WHERE id = ${existing.id}
          `);
        } else {
          const creatorId = reuniao.closer_id ?? BigInt(0);
          await tx.$executeRaw(Prisma.sql`
            INSERT INTO analytics.lead_perfil (
              lead_id, creator_id,
              budget, authority, need, timing,
              personalidade, comunicacao, motivacao, gatilhos, duvidas,
              objecoes, pontos_conexao, concorrentes, expectativas, observacao,
              ja_importou, pesquisou_servicos, cargo_empresa, valor_investimento,
              ramo_atuacao, perfil_negocio,
              deletado, created_at
            ) VALUES (
              ${reuniao.lead_id}, ${creatorId},
              ${perfil.budget ?? null}, ${perfil.authority ?? null},
              ${perfil.need ?? null}, ${perfil.timing ?? null},
              ${perfil.personalidade ?? null}, ${perfil.comunicacao ?? null},
              ${perfil.motivacao ?? null}, ${perfil.gatilhos ?? null},
              ${perfil.duvidas ?? null}, ${perfil.objecoes ?? null},
              ${perfil.pontosConexao ?? null}, ${perfil.concorrentes ?? null},
              ${perfil.expectativas ?? null}, ${perfil.observacao ?? null},
              ${perfil.jaImportou ?? null}, ${perfil.pesquisouServicos ?? null},
              ${perfil.cargoEmpresa ?? null},
              ${perfil.valorInvestimento !== undefined && perfil.valorInvestimento !== null ? new Prisma.Decimal(perfil.valorInvestimento) : null},
              ${perfil.ramoAtuacao ?? null}, ${perfil.perfilNegocio ?? null},
              false, NOW()
            )
          `);
        }
      }
    });

    return { ok: true };
  }
}
