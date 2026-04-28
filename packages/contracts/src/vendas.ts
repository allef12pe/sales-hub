import { z } from "zod";

// ─── Venda resumida (lista) ────────────────────────────────────────────────

export const VendaSummarySchema = z.object({
  id: z.string(),
  dataWon: z.string().datetime().nullable(),
  valor: z.string().nullable(),   // Decimal → string para evitar perda de precisão
  produto: z.string().nullable(),
  sinal: z.boolean().nullable(),
  leadNumber: z.string().nullable(),
  // Dados desnormalizados do lead
  leadNome: z.string().nullable(),
  leadEmpresa: z.string().nullable(),
  // Responsáveis
  closerNome: z.string().nullable(),
  sdrNome: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().nullable(),
});

export type VendaSummary = z.infer<typeof VendaSummarySchema>;

// ─── Venda detalhada ──────────────────────────────────────────────────────

export const VendaDetailSchema = VendaSummarySchema.extend({
  leadId: z.string().nullable(),
  closerId: z.string().nullable(),
  sdrId: z.string().nullable(),
  creatorId: z.string().nullable(),
  ownerId: z.string().nullable(),
  activityNutshellId: z.string().nullable(),
});

export type VendaDetail = z.infer<typeof VendaDetailSchema>;

// ─── Query params ─────────────────────────────────────────────────────────

export const ListVendasQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
  search: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type ListVendasQuery = z.infer<typeof ListVendasQuerySchema>;

// ─── Response ─────────────────────────────────────────────────────────────

export const ListVendasResponseSchema = z.object({
  data: z.array(VendaSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export type ListVendasResponse = z.infer<typeof ListVendasResponseSchema>;
