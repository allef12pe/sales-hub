import { z } from "zod";

// ─── Time (resposta) ──────────────────────────────────────────────────────

export const TimeAdminSchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  nutshellId: z.string().nullable(),
  membrosCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
});
export type TimeAdmin = z.infer<typeof TimeAdminSchema>;

// ─── Create ───────────────────────────────────────────────────────────────

export const CreateTimeSchema = z.object({
  nome: z.string().min(1).max(120),
  nutshellId: z.string().optional().nullable(),
});
export type CreateTime = z.infer<typeof CreateTimeSchema>;

// ─── Update ───────────────────────────────────────────────────────────────

export const UpdateTimeSchema = z.object({
  nome: z.string().min(1).max(120).optional(),
  nutshellId: z.string().optional().nullable(),
});
export type UpdateTime = z.infer<typeof UpdateTimeSchema>;
