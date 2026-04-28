import { z } from "zod";

// ─── Reunião resumida (lista) ──────────────────────────────────────────────

export const ReuniaoSummarySchema = z.object({
  id: z.string(),
  dataAgendada: z.string().datetime(),
  dataFinalAgendada: z.string().datetime().nullable(),
  dataRealizada: z.string().datetime().nullable(),
  resultado: z.string().nullable(),
  observacoes: z.string().nullable(),
  statusId: z.string().nullable(),
  linkReuniao: z.string().nullable(),
  leadNumber: z.string().nullable(),
  duracao: z.number().nullable(),
  // Dados desnormalizados do lead (join)
  leadNome: z.string().nullable(),
  leadEmail: z.string().nullable(),
  leadEmpresa: z.string().nullable(),
  // Responsáveis
  closerNome: z.string().nullable(),
  sdrNome: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().nullable(),
});

export type ReuniaoSummary = z.infer<typeof ReuniaoSummarySchema>;

// ─── Reunião detalhada ────────────────────────────────────────────────────

export const ReuniaoDetailSchema = ReuniaoSummarySchema.extend({
  leadId: z.string(),
  closerId: z.string().nullable(),
  sdrId: z.string().nullable(),
  creatorId: z.string().nullable(),
  linkGravacao: z.string().nullable(),
  linkTranscricao: z.string().nullable(),
});

export type ReuniaoDetail = z.infer<typeof ReuniaoDetailSchema>;

// ─── Query params ─────────────────────────────────────────────────────────

export const ListReunioesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
  search: z.string().optional(),
  statusId: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  closerId: z.string().optional(),
  sdrId: z.string().optional(),
  source: z.string().optional(),
});

export type ListReunioesQuery = z.infer<typeof ListReunioesQuerySchema>;

// ─── Response ─────────────────────────────────────────────────────────────

export const ListReunioesResponseSchema = z.object({
  data: z.array(ReuniaoSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export type ListReunioesResponse = z.infer<typeof ListReunioesResponseSchema>;

// ─── Update (PATCH) ───────────────────────────────────────────────────────

export const UpdateReuniaoSchema = z.object({
  statusId: z.string().optional(),
  resultado: z.string().nullable().optional(),
  observacoes: z.string().nullable().optional(),
  dataRealizada: z.string().datetime().nullable().optional(),
  linkGravacao: z.string().nullable().optional(),
  linkTranscricao: z.string().nullable().optional(),
});

export type UpdateReuniao = z.infer<typeof UpdateReuniaoSchema>;
