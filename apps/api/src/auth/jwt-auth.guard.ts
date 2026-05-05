import { Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/**
 * Guard JWT — aplique em qualquer rota que exija autenticação:
 *   @UseGuards(JwtAuthGuard)
 *
 * Lê o cookie "access_token", valida com JwtStrategy e popula req.user.
 *
 * Retorna 401 com código distinto para que o frontend diferencie:
 *   - `TOKEN_EXPIRED`     → token JWT vencido (passport-jwt: TokenExpiredError)
 *   - `UNAUTHENTICATED`   → cookie ausente, malformado ou assinatura inválida
 *
 * O frontend trata `TOKEN_EXPIRED` redirecionando para o login com aviso,
 * enquanto demais casos seguem o fluxo padrão de não-autenticado.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  override handleRequest<TUser = unknown>(
    err: Error | null,
    user: TUser | false,
    info: { name?: string; message?: string } | undefined,
  ): TUser {
    if (err || !user) {
      const isExpired = info?.name === "TokenExpiredError";
      throw new UnauthorizedException({
        statusCode: 401,
        code: isExpired ? "TOKEN_EXPIRED" : "UNAUTHENTICATED",
        message: isExpired ? "Sessão expirada" : "Não autenticado",
      });
    }
    return user;
  }
}
