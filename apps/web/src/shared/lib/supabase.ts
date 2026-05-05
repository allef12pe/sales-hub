import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/shared/config/env";

/**
 * Cliente Supabase para uso exclusivo no browser (client components).
 * Responsabilidade única: iniciar o fluxo OAuth do Google.
 *
 * A gestão de sessão (JWT) é feita pela API NestJS — não pelo Supabase.
 * NUNCA importe este arquivo em Server Components ou API Routes.
 *
 * Inicialização lazy: o `createClient` exige URL não-vazia, mas as
 * NEXT_PUBLIC_SUPABASE_* só estão presentes em runtime no browser.
 * Em build (prerender), `env.supabaseUrl` pode ser "" — adiamos a
 * criação até o primeiro acesso.
 */
let _supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (_supabase) return _supabase;
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL/ANON_KEY não definidas.\n" +
        "Em desenvolvimento: configure apps/web/.env\n" +
        "Em deploy (CI): configure as Repository Variables/Secrets no GitHub.",
    );
  }
  _supabase = createClient(env.supabaseUrl, env.supabaseAnonKey);
  return _supabase;
}

/**
 * Proxy que cria o client lazy ao primeiro acesso. Mantém a API
 * `supabase.auth.signInWithOAuth(...)` funcional sem mudar callers.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getSupabase();
    return Reflect.get(client, prop);
  },
});
