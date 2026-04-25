/**
 * Variáveis de ambiente tipadas e validadas em build time.
 * Lança erro claro se uma variável obrigatória estiver ausente,
 * em vez de falhar silenciosamente com `undefined` em runtime.
 */

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Variável de ambiente obrigatória não definida: ${key}\n` +
        `Verifique o arquivo .env (veja .env.example na raiz).`,
    );
  }
  return value;
}

export const env = {
  /** URL base da API NestJS — sem trailing slash */
  apiUrl: requireEnv("NEXT_PUBLIC_API_URL"),

  /** Supabase (apenas para auth client-side no Dia 4) */
  supabaseUrl: process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? "",
  supabaseAnonKey: process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "",

  isDev: process.env["NODE_ENV"] === "development",
  isProd: process.env["NODE_ENV"] === "production",
} as const;
