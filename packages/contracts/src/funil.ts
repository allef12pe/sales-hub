import { z } from "zod";

// ── Lead Status ───────────────────────────────────────────────────────────────

export const FunilLeadStatusSchema = z.object({
  id: z.string(),
  status: z.string(),
  ordem: z.number(),
  descricao: z.string().nullable(),
});
export type FunilLeadStatusItem = z.infer<typeof FunilLeadStatusSchema>;

export const ListFunilLeadStatusesResponseSchema = z.object({ data: z.array(FunilLeadStatusSchema) });
export type ListFunilLeadStatusesResponse = z.infer<typeof ListFunilLeadStatusesResponseSchema>;

export const UpsertLeadStatusSchema = z.object({
  nome: z.string().min(1),
  descricao: z.string().optional().nullable(),
});
export type UpsertLeadStatus = z.infer<typeof UpsertLeadStatusSchema>;

// ── Reuniao Status ────────────────────────────────────────────────────────────

export const ReuniaoStatusItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  ordem: z.number(),
});
export type ReuniaoStatusItem = z.infer<typeof ReuniaoStatusItemSchema>;

export const ListReuniaoStatusesResponseSchema = z.object({ data: z.array(ReuniaoStatusItemSchema) });
export type ListReuniaoStatusesResponse = z.infer<typeof ListReuniaoStatusesResponseSchema>;

export const UpsertReuniaoStatusSchema = z.object({
  label: z.string().min(1),
});
export type UpsertReuniaoStatus = z.infer<typeof UpsertReuniaoStatusSchema>;

// ── Won Status ────────────────────────────────────────────────────────────────

export const WonStatusItemSchema = z.object({
  id: z.string(),
  nome: z.string(),
  ordem: z.number(),
});
export type WonStatusItem = z.infer<typeof WonStatusItemSchema>;

export const ListWonStatusesResponseSchema = z.object({ data: z.array(WonStatusItemSchema) });
export type ListWonStatusesResponse = z.infer<typeof ListWonStatusesResponseSchema>;

export const UpsertWonStatusSchema = z.object({
  nome: z.string().min(1),
});
export type UpsertWonStatus = z.infer<typeof UpsertWonStatusSchema>;

// ── Reorder ───────────────────────────────────────────────────────────────────

export const ReorderSchema = z.object({
  ids: z.array(z.string()).min(1),
});
export type Reorder = z.infer<typeof ReorderSchema>;
