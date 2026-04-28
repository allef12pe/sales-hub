import { Injectable, UnauthorizedException } from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { JwtService } from "@nestjs/jwt";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Response } from "express";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";
import type { JwtPayload } from "./jwt.strategy";

/** Formato do objeto User retornado para o frontend */
export interface UserResponse {
  id: string;
  email: string;
  name: string | null;
  role: string;
  avatarUrl: string | null;
}

@Injectable()
export class AuthService {
  private readonly supabase: SupabaseClient;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {
    // Cliente Supabase com service_role — verifica tokens server-side
    // NUNCA expor esta chave no frontend
    this.supabase = createClient(
      process.env["SUPABASE_URL"] ?? "",
      process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "",
    );
  }

  /**
   * Troca o token Supabase por um JWT próprio em cookie httpOnly.
   * Fluxo: verifica token → busca Usuario → emite JWT → seta cookie → retorna User
   */
  async loginWithSupabaseToken(
    supabaseAccessToken: string,
    res: Response,
  ): Promise<UserResponse> {
    // 1. Valida o token no Supabase — retorna o usuário do auth.users
    const {
      data: { user: supabaseUser },
      error,
    } = await this.supabase.auth.getUser(supabaseAccessToken);

    if (error ?? !supabaseUser) {
      throw new UnauthorizedException("Token Supabase inválido ou expirado");
    }

    // 2. Busca o Usuario na tabela analytics.usuarios pelo auth_id (UUID do Supabase)
    const usuario = await this.prisma.usuario.findFirst({
      where: { authId: supabaseUser.id, deletado: false, ativo: true },
      include: { role: true },
    });

    if (!usuario) {
      throw new UnauthorizedException(
        "Usuário não encontrado no sistema. Solicite acesso ao administrador.",
      );
    }

    // 3. Monta payload do JWT
    const payload: JwtPayload = {
      sub: usuario.id.toString(), // BigInt → string (JSON não serializa BigInt)
      email: usuario.email ?? "",
      name: usuario.nome ?? null,
      role: usuario.role?.nome ?? "sdr",
      authId: supabaseUser.id,
    };

    const accessToken = this.jwtService.sign(payload);

    // 4. Seta cookie httpOnly — o browser envia automaticamente em cada request
    const isProd = process.env["NODE_ENV"] === "production";
    res.cookie("access_token", accessToken, {
      httpOnly: true,
      secure: isProd,               // só HTTPS em produção
      sameSite: "lax",              // protege contra CSRF sem bloquear redirect OAuth
      domain: isProd ? (process.env["COOKIE_DOMAIN"] ?? undefined) : undefined,
      maxAge: 15 * 60 * 1000,       // 15 minutos em ms
    });

    return this.toUserResponse(usuario, usuario.role?.nome);
  }

  /** Busca o usuário pelo ID contido no JWT payload */
  async getMe(userId: string): Promise<UserResponse> {
    const usuario = await this.prisma.usuario.findFirst({
      where: { id: BigInt(userId), deletado: false, ativo: true },
      include: { role: true },
    });

    if (!usuario) {
      throw new UnauthorizedException("Usuário não encontrado");
    }

    return this.toUserResponse(usuario, usuario.role?.nome);
  }

  /** Limpa o cookie de sessão */
  logout(res: Response): void {
    const isProd = process.env["NODE_ENV"] === "production";
    res.clearCookie("access_token", {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      domain: isProd ? (process.env["COOKIE_DOMAIN"] ?? undefined) : undefined,
    });
  }

  // ─── helpers ───────────────────────────────────────────────────────────

  private toUserResponse(
    usuario: { id: bigint; email: string | null; nome: string | null; fotoUrl: string | null },
    roleName: string | null | undefined,
  ): UserResponse {
    return {
      id: usuario.id.toString(),
      email: usuario.email ?? "",
      name: usuario.nome ?? null,
      role: roleName ?? "sdr",
      avatarUrl: usuario.fotoUrl ?? null,
    };
  }
}
