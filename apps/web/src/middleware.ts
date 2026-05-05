import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Rotas de login: acessíveis APENAS quando deslogado.
 * Usuário com token ativo é redirecionado para /leads.
 */
const AUTH_PATHS = ["/auth/login", "/auth/callback"];

/**
 * Rotas SEMPRE públicas: acessíveis com ou sem cookie de sessão.
 * Não desencadeiam redirecionamento em nenhuma direção.
 *   - /unauthorized → mostrada quando a API retorna 403; usuário ainda logado.
 */
const ALWAYS_PUBLIC_PATHS = ["/unauthorized"];

/**
 * Middleware de proteção de rotas.
 *
 * Estratégia: verifica a presença do cookie "access_token".
 *   - Ausente + rota protegida → redireciona para /auth/login
 *   - Presente + rota de login → redireciona para /leads (já logado)
 *   - /unauthorized → sempre acessível (rota pública para 403 da API)
 *
 * A validade real do JWT é verificada pela API em cada request.
 * Token expirado retorna 401 com `code: TOKEN_EXPIRED`, e o api client
 * redireciona para /auth/login?reason=expired (banner de aviso).
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has("access_token");

  const isAlwaysPublic = ALWAYS_PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  if (isAlwaysPublic) return NextResponse.next();

  const isAuthPath = AUTH_PATHS.some((p) => pathname.startsWith(p));

  // Usuário já logado tentando acessar login → manda para /leads
  if (isAuthPath && hasToken) {
    return NextResponse.redirect(new URL("/leads", request.url));
  }

  // Usuário não logado tentando acessar rota protegida → manda para login
  if (!isAuthPath && !hasToken) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname); // preserva destino original
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Aplica o middleware em todas as rotas exceto assets estáticos e internos do Next
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|images).*)"],
};
