import { z } from "zod";

// ─── Tipo (escopo do feriado) ─────────────────────────────────────────────

export const TipoFeriadoSchema = z.enum(["nacional", "estadual", "municipal", "empresa"]);
export type TipoFeriado = z.infer<typeof TipoFeriadoSchema>;

// ─── Feriado (resposta) ───────────────────────────────────────────────────

export const FeriadoSchema = z.object({
  /** YYYY-MM-DD — também serve como PK */
  data: z.string(),
  descricao: z.string(),
  tipo: TipoFeriadoSchema,
  createdAt: z.string().nullable(),
});
export type Feriado = z.infer<typeof FeriadoSchema>;

// ─── Create ───────────────────────────────────────────────────────────────

export const CreateFeriadoSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descricao: z.string().min(1).max(200),
  tipo: TipoFeriadoSchema.optional(),
});
export type CreateFeriado = z.infer<typeof CreateFeriadoSchema>;

// ─── Update ───────────────────────────────────────────────────────────────

export const UpdateFeriadoSchema = z.object({
  descricao: z.string().min(1).max(200).optional(),
  tipo: TipoFeriadoSchema.optional(),
  /** Permite mover pra outra data (ex: corrigir typo). PK muda. */
  novaData: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type UpdateFeriado = z.infer<typeof UpdateFeriadoSchema>;

// ─── List query ───────────────────────────────────────────────────────────

export const ListFeriadosQuerySchema = z.object({
  ano: z.string().regex(/^\d{4}$/).optional(),
  mes: z.string().regex(/^\d{1,2}$/).optional(),
  tipo: TipoFeriadoSchema.optional(),
  busca: z.string().optional(),
});
export type ListFeriadosQuery = z.infer<typeof ListFeriadosQuerySchema>;
