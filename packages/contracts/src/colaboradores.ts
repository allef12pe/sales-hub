import { z } from "zod";

// ─── Colaborador (resposta) ───────────────────────────────────────────────

export const ColaboradorTimeSchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
});
export type ColaboradorTime = z.infer<typeof ColaboradorTimeSchema>;

export const ColaboradorSchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  apelido: z.string().nullable(),
  email: z.string().nullable(),
  fotoUrl: z.string().nullable(),
  /** URL pública da imagem `tipo='icon'` em analytics.usuario_imagens (Supabase Storage). */
  iconUrl: z.string().nullable(),
  ativo: z.boolean(),
  deletado: z.boolean(),
  roleId: z.string().nullable(),
  roleNome: z.string().nullable(),
  times: z.array(ColaboradorTimeSchema),
  nutshellId: z.string().nullable(),
  temNutshell: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
});
export type Colaborador = z.infer<typeof ColaboradorSchema>;

// ─── Create ───────────────────────────────────────────────────────────────

export const CreateColaboradorSchema = z.object({
  nome: z.string().min(1).max(120),
  apelido: z.string().max(120).optional().or(z.literal("").transform(() => undefined)),
  email: z.string().email(),
  roleId: z.string().min(1),
  timeIds: z.array(z.string().min(1)).min(1),
  ativo: z.boolean().optional(),
  fotoUrl: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  /** Se true, também cria no Nutshell. */
  criarNoNutshell: z.boolean().optional(),
});
export type CreateColaborador = z.infer<typeof CreateColaboradorSchema>;

// ─── Update ───────────────────────────────────────────────────────────────

export const UpdateColaboradorSchema = z.object({
  nome: z.string().min(1).max(120).optional(),
  apelido: z.string().max(120).nullable().optional(),
  email: z.string().email().optional(),
  roleId: z.string().optional(),
  timeIds: z.array(z.string().min(1)).optional(),
  ativo: z.boolean().optional(),
  fotoUrl: z.string().url().optional().or(z.literal("").transform(() => null)).nullable(),
});
export type UpdateColaborador = z.infer<typeof UpdateColaboradorSchema>;

// ─── Import (do Nutshell pelo email) ──────────────────────────────────────

export const ImportColaboradorSchema = z.object({
  email: z.string().email(),
  apelido: z.string().max(120).optional(),
  roleId: z.string().min(1),
  timeIds: z.array(z.string().min(1)).min(1),
  ativo: z.boolean().optional(),
  fotoUrl: z.string().url().optional(),
});
export type ImportColaborador = z.infer<typeof ImportColaboradorSchema>;

// ─── Lookup Nutshell por email (preview antes do import) ─────────────────

export const NutshellUserPreviewSchema = z.object({
  found: z.boolean(),
  nutshellId: z.string().nullable(),
  nome: z.string().nullable(),
  email: z.string().nullable(),
});
export type NutshellUserPreview = z.infer<typeof NutshellUserPreviewSchema>;

// ─── Erros específicos retornados pelo backend ───────────────────────────

export const COLABORADOR_ERRORS = {
  NUTSHELL_USER_EXISTS: "NUTSHELL_USER_EXISTS",
  NUTSHELL_UNAVAILABLE: "NUTSHELL_UNAVAILABLE",
  DB_FAILED_AFTER_NUTSHELL_CREATE: "DB_FAILED_AFTER_NUTSHELL_CREATE",
  EMAIL_ALREADY_EXISTS_LOCAL: "EMAIL_ALREADY_EXISTS_LOCAL",
  NUTSHELL_USER_NOT_FOUND: "NUTSHELL_USER_NOT_FOUND",
} as const;
