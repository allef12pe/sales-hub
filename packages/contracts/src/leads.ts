import { z } from "zod";

export const LeadStageSchema = z.enum([
  "new",
  "contacted",
  "qualified",
  "proposal",
  "negotiation",
  "won",
  "lost",
]);
export type LeadStage = z.infer<typeof LeadStageSchema>;

export const LeadSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  company: z.string().nullable(),
  stage: LeadStageSchema,
  ownerId: z.string().uuid().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Lead = z.infer<typeof LeadSchema>;

export const CreateLeadInputSchema = LeadSchema.pick({
  name: true,
  email: true,
  phone: true,
  company: true,
  stage: true,
}).partial({ email: true, phone: true, company: true }).extend({
  stage: LeadStageSchema.default("new"),
});
export type CreateLeadInput = z.infer<typeof CreateLeadInputSchema>;

export const UpdateLeadInputSchema = CreateLeadInputSchema.partial();
export type UpdateLeadInput = z.infer<typeof UpdateLeadInputSchema>;

export const ListLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  stage: LeadStageSchema.optional(),
  search: z.string().optional(),
});
export type ListLeadsQuery = z.infer<typeof ListLeadsQuerySchema>;

export const ListLeadsResponseSchema = z.object({
  data: z.array(LeadSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
export type ListLeadsResponse = z.infer<typeof ListLeadsResponseSchema>;
