import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/**
 * Guard JWT — aplique em qualquer rota que exija autenticação:
 *   @UseGuards(JwtAuthGuard)
 *
 * Lê o cookie "access_token", valida com JwtStrategy e popula req.user.
 * Retorna 401 se o cookie estiver ausente, expirado ou inválido.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
