import { createClient } from "@supabase/supabase-js";
import { env } from "@/shared/config/env";

/**
 * Cliente Supabase para uso exclusivo no browser (client components).
 * Responsabilidade única: iniciar o fluxo OAuth do Google.
 *
 * A gestão de sessão (JWT) é feita pela API NestJS — não pelo Supabase.
 * NUNCA importe este arquivo em Server Components ou API Routes.
 */
export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey);
