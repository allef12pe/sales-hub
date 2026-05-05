import { z } from "zod";

// ─── Usuário resumido ──────────────────────────────────────────────────────

export const UsuarioSummarySchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  email: z.string().nullable(),
  fotoUrl: z.string().nullable(),
  roleNome: z.string().nullable(),
  ativo: z.boolean(),
  nutshellId: z.number().nullable(),
});

export type UsuarioSummary = z.infer<typeof UsuarioSummarySchema>;

// ─── Query params ─────────────────────────────────────────────────────────

export const ListUsuariosQuerySchema = z.object({
  funcao: z.string().optional(),  // "SDR" | "Closer" | "Admin" etc.
});

export type ListUsuariosQuery = z.infer<typeof ListUsuariosQuerySchema>;

// ─── Response ─────────────────────────────────────────────────────────────

export const ListUsuariosResponseSchema = z.object({
  data: z.array(UsuarioSummarySchema),
});

export type ListUsuariosResponse = z.infer<typeof ListUsuariosResponseSchema>;
