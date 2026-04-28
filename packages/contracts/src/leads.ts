import { z } from "zod";

// ─── Sub-tipos ────────────────────────────────────────────────────────────────

export const LeadStatusSchema = z.object({
  id: z.string(),
  status: z.string(),
  ordem: z.number(),
  descricao: z.string().nullable(),
});
export type LeadStatus = z.infer<typeof LeadStatusSchema>;

export const LeadEtapaSchema = z.object({
  id: z.string(),
  nome: z.string(),
  ordem: z.number(),
  descricao: z.string().nullable(),
});
export type LeadEtapa = z.infer<typeof LeadEtapaSchema>;

// ─── Lead resumido (listagem) ─────────────────────────────────────────────────

export const LeadSummarySchema = z.object({
  id: z.string(),
  leadNumber: z.string().nullable(),
  nome: z.string().nullable(),
  email: z.string().nullable(),
  telefone: z.string().nullable(),
  empresa: z.string().nullable(),
  faturamento: z.string().nullable(),
  source: z.string().nullable(),
  campaign: z.string().nullable(),
  possui100k: z.boolean().nullable(),
  sdrName: z.string().nullable(),
  status: LeadStatusSchema.nullable(),
  etapa: LeadEtapaSchema.nullable(),
  tags: z.array(z.string()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().nullable(),
});
export type LeadSummary = z.infer<typeof LeadSummarySchema>;

// ─── Lead detalhado (perfil) ──────────────────────────────────────────────────

export const LeadDetailSchema = LeadSummarySchema.extend({
  sourceTag: z.string().nullable(),
  pagina: z.string().nullable(),
  duplicado: z.boolean().nullable(),
  sdrId: z.string().nullable(),
  closerId: z.string().nullable(),
  assigneeId: z.string().nullable(),
  creatorId: z.string().nullable(),
});
export type LeadDetail = z.infer<typeof LeadDetailSchema>;

// ─── Query params da listagem ─────────────────────────────────────────────────

export const ListLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().optional(),
  statusId: z.string().optional(),
  etapaId: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
export type ListLeadsQuery = z.infer<typeof ListLeadsQuerySchema>;

// ─── Resposta da listagem ─────────────────────────────────────────────────────

export const ListLeadsResponseSchema = z.object({
  data: z.array(LeadSummarySchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type ListLeadsResponse = z.infer<typeof ListLeadsResponseSchema>;
