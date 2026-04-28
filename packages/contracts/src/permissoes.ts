import { z } from "zod";

// ─── Permissão record (leitura) ───────────────────────────────────────────────

export const PermissaoRecordSchema = z.object({
  id: z.string(),
  usuarioId: z.string(),
  segmentoId: z.string().nullable(),
  timeId: z.string().nullable(),
  roleId: z.string().nullable(),
  escopo: z.string(),
  relacaoTipo: z.string(),
});
export type PermissaoRecord = z.infer<typeof PermissaoRecordSchema>;

export const ListPermissoesResponseSchema = z.object({
  data: z.array(PermissaoRecordSchema),
});
export type ListPermissoesResponse = z.infer<typeof ListPermissoesResponseSchema>;

// ─── Upsert / delete ─────────────────────────────────────────────────────────

export const UpsertPermissaoItemSchema = z.object({
  usuarioId: z.string(),
  escopo: z.string().default("proprio"),
  relacaoTipo: z.string().default("none"),
  usuarioAlvoId: z.string().nullable().optional(),
  timeId: z.string().nullable().optional(),
  roleId: z.string().nullable().optional(),
  segmentoId: z.string().nullable().optional(),
});

export const BatchPermissoesSchema = z.object({
  permissao: z.string().min(1),
  upsert: z.array(UpsertPermissaoItemSchema).default([]),
  deleteIds: z.array(z.string()).default([]),
});
export type BatchPermissoes = z.infer<typeof BatchPermissoesSchema>;

// ─── Segmento ────────────────────────────────────────────────────────────────

export const SegmentoSchema = z.object({
  id: z.string(),
  nome: z.string(),
  descricao: z.string().nullable(),
  entidadeTipo: z.string(),
  ativo: z.boolean(),
});
export type Segmento = z.infer<typeof SegmentoSchema>;

export const ListSegmentosResponseSchema = z.object({
  data: z.array(SegmentoSchema),
});
export type ListSegmentosResponse = z.infer<typeof ListSegmentosResponseSchema>;
