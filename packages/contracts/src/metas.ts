import { z } from "zod";

// ─── Granularidade ────────────────────────────────────────────────────────

export const GranularidadeSchema = z.enum(["diaria", "semanal", "mensal", "trimestral", "anual"]);
export type Granularidade = z.infer<typeof GranularidadeSchema>;

// ─── Escopo (derivado dos campos preenchidos) ────────────────────────────
// individual: usuario_id preenchido (sobrescreve role/time/global)
// time:       time_id preenchido (sobrescreve role/global)
// role:       role_id preenchido (sobrescreve global) — ex: meta para todos SDRs
// global:     todos NULL (meta padrão da empresa)

export const EscopoMetaSchema = z.enum(["individual", "time", "role", "global"]);
export type EscopoMeta = z.infer<typeof EscopoMetaSchema>;

// ─── Meta (resposta) ──────────────────────────────────────────────────────

export const MetaSchema = z.object({
  id: z.string(),
  granularidade: GranularidadeSchema,
  metrica: z.string(),
  usuarioId: z.string().nullable(),
  timeId: z.string().nullable(),
  roleId: z.string().nullable(),
  periodoInicio: z.string(), // YYYY-MM-DD
  periodoFim: z.string(),    // YYYY-MM-DD
  valor: z.number(),
  ativo: z.boolean(),
  nivel: z.number().int().min(1).max(3),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Display joins
  usuarioNome: z.string().nullable().optional(),
  timeNome: z.string().nullable().optional(),
  roleNome: z.string().nullable().optional(),
  escopo: EscopoMetaSchema,
});

export type Meta = z.infer<typeof MetaSchema>;

// ─── Create / Update payloads ─────────────────────────────────────────────

export const CreateMetaSchema = z.object({
  granularidade: GranularidadeSchema,
  metrica: z.string().min(1).max(64),
  usuarioId: z.string().nullable().optional(),
  timeId: z.string().nullable().optional(),
  roleId: z.string().nullable().optional(),
  periodoInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodoFim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  valor: z.number(),
  ativo: z.boolean().optional(),
  nivel: z.number().int().min(1).max(3).optional(),
});
export type CreateMeta = z.infer<typeof CreateMetaSchema>;

export const UpdateMetaSchema = CreateMetaSchema.partial();
export type UpdateMeta = z.infer<typeof UpdateMetaSchema>;

// ─── List query ───────────────────────────────────────────────────────────

export const ListMetasQuerySchema = z.object({
  escopo: EscopoMetaSchema.optional(),
  metrica: z.string().optional(),
  granularidade: GranularidadeSchema.optional(),
  usuarioId: z.string().optional(),
  timeId: z.string().optional(),
  roleId: z.string().optional(),
  ativo: z.enum(["true", "false"]).optional(),
  nivel: z.enum(["1", "2", "3"]).optional(),
  periodoInicio: z.string().optional(),
  periodoFim: z.string().optional(),
});
export type ListMetasQuery = z.infer<typeof ListMetasQuerySchema>;

// ─── Métricas conhecidas (sugestão pra UI; backend aceita qualquer string) ──

export const METRICAS_CONHECIDAS = [
  { value: "faturamento", label: "Faturamento (R$)" },
  { value: "ticket_medio", label: "Ticket Médio (R$)" },
  { value: "won", label: "Won (vendas)" },
  { value: "ra", label: "RA (Reunião Agendada)" },
  { value: "rr", label: "RR (Reunião Realizada)" },
  { value: "no_show", label: "No-show (%)" },
  { value: "sem_contato", label: "Sem Contato (%)" },
  { value: "new_ra", label: "New/RA (%)" },
  { value: "rr_won", label: "RR/WON (%)" },
  { value: "win_rate", label: "Win Rate (%)" },
  { value: "tentativas", label: "Tentativas" },
  { value: "vai_fechar", label: "Vai Fechar" },
] as const;
