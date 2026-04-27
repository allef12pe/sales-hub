import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Rotas acessíveis sem autenticação */
const PUBLIC_PATHS = ["/auth/login", "/auth/callback"];

/**
 * Middleware de proteção de rotas.
 *
 * Estratégia: verifica a presença do cookie "access_token".
 *   - Ausente + rota protegida → redireciona para /auth/login
 *   - Presente + rota pública  → redireciona para /leads (já logado)
 *
 * A validade real do JWT é verificada pela API em cada request.
 * Se o token expirou, a API retorna 401 e o AuthProvider limpa o store,
 * o que aciona o redirect do middleware na próxima navegação.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has("access_token");
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Usuário já logado tentando acessar login → manda para /leads
  if (isPublicPath && hasToken) {
    return NextResponse.redirect(new URL("/leads", request.url));
  }

  // Usuário não logado tentando acessar rota protegida → manda para login
  if (!isPublicPath && !hasToken) {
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
