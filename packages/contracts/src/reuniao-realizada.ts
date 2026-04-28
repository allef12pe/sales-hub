import { z } from "zod";

// ─── Lead Perfil ──────────────────────────────────────────────────────────────

export const LeadPerfilSchema = z.object({
  id: z.string().optional(),
  leadId: z.string().optional(),

  // BANT
  budget: z.boolean().nullable().optional(),
  authority: z.boolean().nullable().optional(),
  need: z.boolean().nullable().optional(),
  timing: z.boolean().nullable().optional(),

  // Perfil comportamental
  personalidade: z.string().nullable().optional(),
  comunicacao: z.string().nullable().optional(),
  motivacao: z.string().nullable().optional(),
  gatilhos: z.string().nullable().optional(),
  duvidas: z.string().nullable().optional(),
  objecoes: z.string().nullable().optional(),
  pontosConexao: z.string().nullable().optional(),
  concorrentes: z.string().nullable().optional(),
  expectativas: z.string().nullable().optional(),
  observacao: z.string().nullable().optional(),

  // Dados de negócio
  jaImportou: z.boolean().nullable().optional(),
  pesquisouServicos: z.boolean().nullable().optional(),
  cargoEmpresa: z.string().nullable().optional(),
  valorInvestimento: z.string().nullable().optional(),
  ramoAtuacao: z.string().nullable().optional(),
  perfilNegocio: z.string().nullable().optional(),
});

export type LeadPerfil = z.infer<typeof LeadPerfilSchema>;

// ─── Feedback body (PUT /reunioes/:id/feedback) ───────────────────────────────

export const ReuniaoFeedbackBodySchema = z.object({
  // Dados da reunião
  resultado: z.string().nullable().optional(),
  observacoes: z.string().nullable().optional(),

  // Lead perfil
  perfil: LeadPerfilSchema.optional(),
});

export type ReuniaoFeedbackBody = z.infer<typeof ReuniaoFeedbackBodySchema>;

// ─── Feedback response (GET /reunioes/:id/feedback) ───────────────────────────

export const ReuniaoFeedbackResponseSchema = z.object({
  reuniaoId: z.string(),
  leadId: z.string(),
  leadNome: z.string().nullable(),
  leadEmpresa: z.string().nullable(),
  closerNome: z.string().nullable(),
  sdrNome: z.string().nullable(),
  dataAgendada: z.string(),
  dataRealizada: z.string().nullable(),
  resultado: z.string().nullable(),
  observacoes: z.string().nullable(),
  perfil: LeadPerfilSchema.nullable(),
});

export type ReuniaoFeedbackResponse = z.infer<typeof ReuniaoFeedbackResponseSchema>;

// ─── Pendentes list item ──────────────────────────────────────────────────────

export const ReuniaoRealizadaPendenteSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  leadNome: z.string().nullable(),
  leadEmpresa: z.string().nullable(),
  closerNome: z.string().nullable(),
  sdrNome: z.string().nullable(),
  dataAgendada: z.string(),
  dataRealizada: z.string().nullable(),
  resultado: z.string().nullable(),
});

export type ReuniaoRealizadaPendente = z.infer<typeof ReuniaoRealizadaPendenteSchema>;

export const ListReunioesPendentesResponseSchema = z.object({
  data: z.array(ReuniaoRealizadaPendenteSchema),
  total: z.number(),
});

export type ListReunioesPendentesResponse = z.infer<typeof ListReunioesPendentesResponseSchema>;
