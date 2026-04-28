/**
 * Variáveis de ambiente tipadas.
 * Next.js substitui process.env.NEXT_PUBLIC_* em build time via análise
 * estática — por isso cada variável deve ser acessada com a chave literal,
 * não via process.env[key] dinâmico.
 */

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
if (!apiUrl) {
  throw new Error(
    "Variável de ambiente obrigatória não definida: NEXT_PUBLIC_API_URL\n" +
      "Verifique o arquivo apps/web/.env.",
  );
}

export const env = {
  /** URL base da API NestJS — sem trailing slash */
  apiUrl,

  /** Supabase (apenas para auth client-side) */
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",

  isDev: process.env.NODE_ENV === "development",
  isProd: process.env.NODE_ENV === "production",
} as const;
