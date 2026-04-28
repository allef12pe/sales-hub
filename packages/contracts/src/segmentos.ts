import { z } from "zod";

// ─── Operadores ───────────────────────────────────────────────────────────────

export const OPERATOR_LABELS: Record<string, string> = {
  "=": "igual a",
  "!=": "diferente de",
  ">": "maior que",
  ">=": "maior ou igual a",
  "<": "menor que",
  "<=": "menor ou igual a",
  "like": "contém",
  "not like": "não contém",
  "is null": "está vazio",
  "is not null": "não está vazio",
  "in": "está entre",
};

// ─── Entidade Atributo ────────────────────────────────────────────────────────

export const AtributoOpcaoSchema = z.object({
  valor: z.string(),
  label: z.string(),
});
export type AtributoOpcao = z.infer<typeof AtributoOpcaoSchema>;

export const EntidadeAtributoSchema = z.object({
  id: z.string(),
  code: z.string(),
  label: z.string(),
  dadoTipo: z.string(),
  operadores: z.array(z.string()),
  opcoes: z.array(AtributoOpcaoSchema).nullable(),
});
export type EntidadeAtributo = z.infer<typeof EntidadeAtributoSchema>;

export const ListEntidadeAtributosResponseSchema = z.object({
  data: z.array(EntidadeAtributoSchema),
});
export type ListEntidadeAtributosResponse = z.infer<typeof ListEntidadeAtributosResponseSchema>;

// ─── Segmento Condição / Grupo ────────────────────────────────────────────────

export const SegmentoCondicaoSchema = z.object({
  atributoId: z.string(),
  operador: z.string(),
  valor: z.string(),
});
export type SegmentoCondicao = z.infer<typeof SegmentoCondicaoSchema>;

export const SegmentoGrupoSchema = z.object({
  ordem: z.number().int(),
  condicoes: z.array(SegmentoCondicaoSchema),
});
export type SegmentoGrupo = z.infer<typeof SegmentoGrupoSchema>;

// ─── Segmento Detalhe (leitura com grupos) ────────────────────────────────────

export const SegmentoDetalheSchema = z.object({
  id: z.string(),
  nome: z.string(),
  descricao: z.string().nullable(),
  entidadeTipo: z.string(),
  ativo: z.boolean(),
  grupos: z.array(SegmentoGrupoSchema),
});
export type SegmentoDetalhe = z.infer<typeof SegmentoDetalheSchema>;

// ─── Upsert ───────────────────────────────────────────────────────────────────

export const UpsertSegmentoSchema = z.object({
  nome: z.string().min(1),
  descricao: z.string().nullable().optional(),
  entidadeTipo: z.string().min(1),
  ativo: z.boolean().default(true),
  grupos: z.array(SegmentoGrupoSchema).default([]),
});
export type UpsertSegmento = z.infer<typeof UpsertSegmentoSchema>;
