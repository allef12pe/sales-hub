import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import type { Request, Response } from "express";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import type { LoginCallbackDto } from "./dto/login-callback.dto";
import type { JwtPayload } from "./jwt.strategy";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /api/auth/login
   * Recebe o token Supabase do frontend, valida e emite cookie JWT.
   */
  @Post("login")
  @HttpCode(200)
  @ApiOperation({
    summary: "Login com Google OAuth",
    description:
      "Troca o supabaseAccessToken (obtido após OAuth) por um JWT httpOnly cookie próprio.",
  })
  async login(
    @Body() dto: LoginCallbackDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.loginWithSupabaseToken(dto.supabaseAccessToken, res);
  }

  /**
   * GET /api/auth/me
   * Retorna o usuário da sessão atual (lido do JWT cookie).
   */
  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth("access_token")
  @ApiOperation({ summary: "Retorna o usuário autenticado" })
  @ApiUnauthorizedResponse({ description: "Cookie ausente ou JWT expirado" })
  async me(@Req() req: Request) {
    const payload = req.user as JwtPayload;
    const user = await this.authService.getMe(payload.sub);
    // tokenExp = Unix timestamp (segundos) — frontend agenda auto-logout
    return { ...user, tokenExp: payload.exp ?? null };
  }

  /**
   * POST /api/auth/logout
   * Limpa o cookie de sessão.
   */
  @Post("logout")
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth("access_token")
  @ApiOperation({ summary: "Encerra a sessão e limpa o cookie JWT" })
  logout(@Res({ passthrough: true }) res: Response) {
    this.authService.logout(res);
    return { message: "Sessão encerrada com sucesso" };
  }
}
