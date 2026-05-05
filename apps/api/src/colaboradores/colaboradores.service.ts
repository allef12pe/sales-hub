import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type {
  Colaborador,
  CreateColaborador,
  ImportColaborador,
  NutshellUserPreview,
  UpdateColaborador,
} from "@sales-hub/contracts";
import { COLABORADOR_ERRORS } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRpcService } from "../nutshell/nutshell-rpc.service";

interface UsuarioRow {
  id: bigint;
  nome: string | null;
  apelido: string | null;
  email: string | null;
  fotoUrl: string | null;
  ativo: boolean;
  deletado: boolean;
  roleId: bigint | null;
  timeId?: bigint | null;
  nutshellId: bigint | null;
  createdAt: Date;
  updatedAt: Date | null;
  role?: { id: bigint; nome: string } | null;
}

@Injectable()
export class ColaboradoresService {
  private readonly logger = new Logger(ColaboradoresService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly nutshellRpc: NutshellRpcService,
  ) {}

  // ── Serialization ──────────────────────────────────────────────────────

  /**
   * Constrói URL pública do Supabase Storage para uma imagem do bucket+path.
   * Usa SUPABASE_URL do env. Se ausente, retorna null (frontend cai no fallback de iniciais).
   */
  private buildStorageUrl(bucket: string, path: string): string | null {
    const base = process.env["SUPABASE_URL"]?.replace(/\/$/, "");
    if (!base) return null;
    return `${base}/storage/v1/object/public/${bucket}/${encodeURI(path)}`;
  }

  /** Serializa 1 usuário usando dados pré-carregados (evita N+1). */
  private serializeWith(
    row: UsuarioRow,
    timeMembros: Array<{ timeId: bigint | null; time: { id: bigint; nome: string | null } | null }>,
    iconImage: { bucket: string; path: string } | null,
  ): Colaborador {
    const times = timeMembros
      .filter((m) => m.timeId != null && m.time != null)
      .map((m) => ({ id: m.timeId!.toString(), nome: m.time?.nome ?? null }));
    const iconUrl = iconImage ? this.buildStorageUrl(iconImage.bucket, iconImage.path) : null;
    return {
      id: row.id.toString(),
      nome: row.nome,
      apelido: row.apelido,
      email: row.email,
      fotoUrl: row.fotoUrl,
      iconUrl,
      ativo: row.ativo,
      deletado: row.deletado,
      roleId: row.roleId?.toString() ?? null,
      roleNome: row.role?.nome ?? null,
      times,
      nutshellId: row.nutshellId?.toString() ?? null,
      temNutshell: row.nutshellId != null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt?.toISOString() ?? null,
    };
  }

  /** Versão single-user (usada em create/update/import — retornos de mutations). */
  private async serialize(row: UsuarioRow): Promise<Colaborador> {
    const [membros, icon] = await Promise.all([
      this.prisma.timeMembro.findMany({
        where: { usuarioId: row.id },
        include: { time: { select: { id: true, nome: true } } },
      }),
      this.prisma.usuarioImagem.findFirst({
        where: { usuarioId: row.id, tipo: "icon" },
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    return this.serializeWith(row, membros, icon ? { bucket: icon.bucket, path: icon.path } : null);
  }

  // ── Helpers ────────────────────────────────────────────────────────────

  /**
   * Wrap any Nutshell call. If it fails (timeout, network, error), translate
   * to a 503 with a stable error code so the frontend shows a clear message.
   */
  private async callNutshell<T>(label: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[Colaboradores] Nutshell ${label} falhou: ${msg}`);
      throw new ServiceUnavailableException({
        statusCode: 503,
        code: COLABORADOR_ERRORS.NUTSHELL_UNAVAILABLE,
        message: `Nutshell indisponível ao tentar ${label}. Operação cancelada. Tente novamente em alguns instantes.`,
        detail: msg,
      });
    }
  }

  /**
   * Cria registro local. Retry simples se falhar (transient erros tipo deadlock).
   * Se o segundo retry também falhar, lança DB_FAILED_AFTER_NUTSHELL_CREATE pra
   * que o frontend instrua o admin a usar Importar (Nutshell já tem o usuário).
   */
  private async insertLocalWithRetry(
    data: {
      nome: string;
      apelido: string | null;
      email: string;
      fotoUrl: string | null;
      ativo: boolean;
      roleId: bigint;
      nutshellId: bigint | null;
    },
    nutshellExisted: boolean,
  ): Promise<UsuarioRow> {
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // ID precisa ser informado (não tem default — schema legado)
        const maxId = await this.prisma.usuario.aggregate({ _max: { id: true } });
        const nextId = (maxId._max.id ?? BigInt(0)) + BigInt(1);
        const created = await this.prisma.usuario.create({
          data: {
            id: nextId,
            nome: data.nome,
            apelido: data.apelido,
            email: data.email,
            fotoUrl: data.fotoUrl,
            ativo: data.ativo,
            deletado: false,
            roleId: data.roleId,
            nutshellId: data.nutshellId,
          },
          include: { role: { select: { id: true, nome: true } } },
        });
        return created as UsuarioRow;
      } catch (err) {
        lastErr = err;
        this.logger.warn(
          `[Colaboradores] DB insert tentativa ${attempt + 1} falhou: ${err instanceof Error ? err.message : String(err)}`,
        );
        if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
      }
    }
    if (nutshellExisted) {
      throw new InternalServerErrorException({
        statusCode: 500,
        code: COLABORADOR_ERRORS.DB_FAILED_AFTER_NUTSHELL_CREATE,
        message:
          "Usuário criado no Nutshell mas falhou ao salvar no banco. Use a opção 'Importar do Nutshell' para sincronizar manualmente.",
        detail: lastErr instanceof Error ? lastErr.message : String(lastErr),
      });
    }
    throw new InternalServerErrorException({
      statusCode: 500,
      message: "Falha ao criar usuário no banco",
      detail: lastErr instanceof Error ? lastErr.message : String(lastErr),
    });
  }

  /** Vincula usuário a múltiplos times. Substitui todos os vínculos antigos. */
  private async linkTimes(usuarioId: bigint, timeIds: bigint[]) {
    await this.prisma.timeMembro.deleteMany({ where: { usuarioId } });
    if (timeIds.length === 0) return;
    const maxId = await this.prisma.timeMembro.aggregate({ _max: { id: true } });
    let nextId = (maxId._max.id ?? BigInt(0)) + BigInt(1);
    // createMany não retorna ids — uso loop pra controlar IDs sequenciais (schema legado sem default)
    for (const timeId of timeIds) {
      await this.prisma.timeMembro.create({ data: { id: nextId, usuarioId, timeId } });
      nextId += BigInt(1);
    }
  }

  // ── List ───────────────────────────────────────────────────────────────

  async list(): Promise<Colaborador[]> {
    const rows = await this.prisma.usuario.findMany({
      where: { deletado: false, roleId: { not: null } },
      include: { role: { select: { id: true, nome: true } } },
      orderBy: [{ ativo: "desc" }, { nome: "asc" }],
    });
    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);

    // Batch: 1 query para todos time_membros + 1 query para todos icons (evita N+1)
    const [allMembros, allIcons] = await Promise.all([
      this.prisma.timeMembro.findMany({
        where: { usuarioId: { in: ids } },
        include: { time: { select: { id: true, nome: true } } },
      }),
      this.prisma.usuarioImagem.findMany({
        where: { usuarioId: { in: ids }, tipo: "icon" },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    // Group by usuarioId
    const membrosByUser = new Map<string, typeof allMembros>();
    for (const m of allMembros) {
      if (m.usuarioId == null) continue;
      const k = m.usuarioId.toString();
      const existing = membrosByUser.get(k) ?? [];
      existing.push(m);
      membrosByUser.set(k, existing);
    }
    const iconByUser = new Map<string, { bucket: string; path: string }>();
    for (const img of allIcons) {
      const k = img.usuarioId.toString();
      // updatedAt desc → primeiro hit é o mais recente
      if (!iconByUser.has(k)) iconByUser.set(k, { bucket: img.bucket, path: img.path });
    }

    return rows.map((r) => {
      const k = r.id.toString();
      return this.serializeWith(
        r as UsuarioRow,
        membrosByUser.get(k) ?? [],
        iconByUser.get(k) ?? null,
      );
    });
  }

  // ── Lookup Nutshell preview ────────────────────────────────────────────

  async lookupNutshell(email: string): Promise<NutshellUserPreview> {
    const found = await this.callNutshell("buscar usuário por email", () =>
      this.nutshellRpc.findUserByEmail(email),
    );
    if (!found) {
      return { found: false, nutshellId: null, nome: null, email: null };
    }
    return {
      found: true,
      nutshellId: String(found.id),
      nome: found.name ?? null,
      email: (found.emails ?? [])[0] ?? null,
    };
  }

  // ── Create ─────────────────────────────────────────────────────────────

  async create(data: CreateColaborador): Promise<Colaborador> {
    // Conflito local por email
    const existsLocal = await this.prisma.usuario.findFirst({
      where: { email: data.email, deletado: false },
    });
    if (existsLocal) {
      throw new ConflictException({
        statusCode: 409,
        code: COLABORADOR_ERRORS.EMAIL_ALREADY_EXISTS_LOCAL,
        message: `Já existe colaborador com email ${data.email}.`,
      });
    }

    let nutshellId: bigint | null = null;
    let nutshellExisted = false;

    if (data.criarNoNutshell) {
      // 1. Verifica se já existe no Nutshell
      const existing = await this.callNutshell("verificar email no Nutshell", () =>
        this.nutshellRpc.findUserByEmail(data.email),
      );
      if (existing) {
        throw new ConflictException({
          statusCode: 409,
          code: COLABORADOR_ERRORS.NUTSHELL_USER_EXISTS,
          message: `Email ${data.email} já existe no Nutshell. Use a opção "Importar do Nutshell" em vez de criar.`,
          nutshellId: String(existing.id),
        });
      }

      // 2. Cria no Nutshell
      const created = await this.callNutshell("criar usuário no Nutshell", () =>
        this.nutshellRpc.newUser({
          email: data.email,
          name: data.nome,
          isEnabled: data.ativo ?? true,
        }),
      );
      nutshellId = BigInt(created.id);
      nutshellExisted = true;
    }

    // 3. Insere no banco (com retry; se falhar e Nutshell criou, lança erro especial)
    const inserted = await this.insertLocalWithRetry(
      {
        nome: data.nome,
        apelido: data.apelido ?? null,
        email: data.email,
        fotoUrl: data.fotoUrl ?? null,
        ativo: data.ativo ?? true,
        roleId: BigInt(data.roleId),
        nutshellId,
      },
      nutshellExisted,
    );

    // 4. Vincula times
    await this.linkTimes(inserted.id, data.timeIds.map((t) => BigInt(t)));

    return this.serialize(inserted);
  }

  // ── Import (Nutshell → DB) ─────────────────────────────────────────────

  async importFromNutshell(data: ImportColaborador): Promise<Colaborador> {
    const found = await this.callNutshell("buscar usuário no Nutshell", () =>
      this.nutshellRpc.findUserByEmail(data.email),
    );
    if (!found) {
      throw new NotFoundException({
        statusCode: 404,
        code: COLABORADOR_ERRORS.NUTSHELL_USER_NOT_FOUND,
        message: `Nenhum usuário encontrado no Nutshell com email ${data.email}.`,
      });
    }

    // Conflito local
    const existsLocal = await this.prisma.usuario.findFirst({
      where: { email: data.email, deletado: false },
    });
    if (existsLocal) {
      throw new ConflictException({
        statusCode: 409,
        code: COLABORADOR_ERRORS.EMAIL_ALREADY_EXISTS_LOCAL,
        message: `Já existe colaborador com email ${data.email}.`,
      });
    }

    const inserted = await this.insertLocalWithRetry(
      {
        nome: found.name ?? data.email,
        apelido: data.apelido ?? null,
        email: data.email,
        fotoUrl: data.fotoUrl ?? null,
        ativo: data.ativo ?? true,
        roleId: BigInt(data.roleId),
        nutshellId: BigInt(found.id),
      },
      false,
    );

    await this.linkTimes(inserted.id, data.timeIds.map((t) => BigInt(t)));
    return this.serialize(inserted);
  }

  // ── Export (DB → Nutshell) ─────────────────────────────────────────────

  async exportToNutshell(id: string): Promise<Colaborador> {
    const idBig = BigInt(id);
    const local = await this.prisma.usuario.findUnique({
      where: { id: idBig },
      include: { role: { select: { id: true, nome: true } } },
    });
    if (!local || local.deletado) throw new NotFoundException("Colaborador não encontrado");
    if (local.nutshellId) {
      throw new ConflictException("Este colaborador já tem nutshell_id. Nada a exportar.");
    }
    if (!local.email) throw new BadRequestException("Colaborador sem email — não pode exportar");

    // Verifica se já existe no Nutshell
    const existing = await this.callNutshell("verificar email no Nutshell", () =>
      this.nutshellRpc.findUserByEmail(local.email!),
    );
    let nutshellId: bigint;
    if (existing) {
      nutshellId = BigInt(existing.id);
    } else {
      const created = await this.callNutshell("criar usuário no Nutshell", () =>
        this.nutshellRpc.newUser({
          email: local.email!,
          name: local.nome ?? local.email!,
          isEnabled: local.ativo,
        }),
      );
      nutshellId = BigInt(created.id);
    }

    const updated = await this.prisma.usuario.update({
      where: { id: idBig },
      data: { nutshellId },
      include: { role: { select: { id: true, nome: true } } },
    });
    return this.serialize(updated as UsuarioRow);
  }

  // ── Update ─────────────────────────────────────────────────────────────

  async update(id: string, data: UpdateColaborador): Promise<Colaborador> {
    const idBig = BigInt(id);
    const existing = await this.prisma.usuario.findUnique({ where: { id: idBig } });
    if (!existing || existing.deletado) throw new NotFoundException("Colaborador não encontrado");

    // NOTA: edição NÃO sincroniza com Nutshell por enquanto (decisão de produto).
    // Quando habilitarmos, restaurar o callNutshell editUser aqui (Nutshell-first).

    const updated = await this.prisma.usuario.update({
      where: { id: idBig },
      data: {
        nome: data.nome ?? undefined,
        apelido: data.apelido === null ? null : (data.apelido ?? undefined),
        email: data.email ?? undefined,
        ativo: data.ativo ?? undefined,
        fotoUrl: data.fotoUrl === null ? null : (data.fotoUrl ?? undefined),
        roleId: data.roleId ? BigInt(data.roleId) : undefined,
      },
      include: { role: { select: { id: true, nome: true } } },
    });

    if (data.timeIds) await this.linkTimes(updated.id, data.timeIds.map((t) => BigInt(t)));

    return this.serialize(updated as UsuarioRow);
  }

  // ── Delete (soft) ──────────────────────────────────────────────────────

  async remove(id: string): Promise<{ ok: true; nutshellMode?: "deleted" | "disabled" }> {
    const idBig = BigInt(id);
    const existing = await this.prisma.usuario.findUnique({ where: { id: idBig } });
    if (!existing || existing.deletado) throw new NotFoundException("Colaborador não encontrado");

    let nutshellMode: "deleted" | "disabled" | undefined;
    if (existing.nutshellId) {
      const result = await this.callNutshell("deletar usuário no Nutshell", () =>
        this.nutshellRpc.deleteUser(Number(existing.nutshellId)),
      );
      nutshellMode = result.mode;
    }

    await this.prisma.usuario.update({
      where: { id: idBig },
      data: { deletado: true, ativo: false },
    });

    return { ok: true, ...(nutshellMode ? { nutshellMode } : {}) };
  }
}
