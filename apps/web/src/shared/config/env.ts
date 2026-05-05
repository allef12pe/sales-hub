/**
 * Variáveis de ambiente tipadas.
 * Next.js substitui process.env.NEXT_PUBLIC_* em build time via análise
 * estática — por isso cada variável deve ser acessada com a chave literal,
 * não via process.env[key] dinâmico.
 *
 * Estratégia de validação:
 *   - Não usamos `throw` em module-level pra não quebrar prerender em build.
 *     (Next 14 pré-renderiza páginas estáticas e qualquer throw aqui aborta
 *     o build inteiro, mesmo quando a página em si não usa apiUrl.)
 *   - A validação acontece tardiamente: o `apiClient` checa antes da 1ª request.
 *   - Em build com NEXT_PUBLIC_API_URL ausente, `apiUrl` fica string vazia;
 *     Next compila o bundle e o erro real só aparece se alguém chamar a API.
 */

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";

export const env = {
  /** URL base da API NestJS — sem trailing slash. Pode ser "" em build sem var (validado em runtime). */
  apiUrl,

  /** Supabase (apenas para auth client-side) */
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",

  isDev: process.env.NODE_ENV === "development",
  isProd: process.env.NODE_ENV === "production",
} as const;

/**
 * Valida que `apiUrl` está definida. Chame antes de fazer requests.
 * Se ausente: erro claro pra desenvolvedor + admin de deploy.
 */
export function assertApiUrl(): string {
  if (!env.apiUrl) {
    throw new Error(
      "NEXT_PUBLIC_API_URL não está definida.\n" +
        "Em desenvolvimento: configure apps/web/.env\n" +
        "Em deploy (CI): configure a Repository Variable `NEXT_PUBLIC_API_URL` em\n" +
        "  Settings → Secrets and variables → Actions → Variables",
    );
  }
  return env.apiUrl;
}
