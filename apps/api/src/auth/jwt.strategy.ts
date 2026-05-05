import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { Request } from "express";

export interface JwtPayload {
  sub: string;       // usuario.id como string (BigInt → string)
  email: string;
  name: string | null;
  role: string;
  authId: string;    // Supabase auth.users.id (UUID)
  /** Unix timestamp (segundos) preenchido pelo passport-jwt ao decodificar. */
  exp?: number;
  /** Issued-at — também preenchido pelo passport-jwt. */
  iat?: number;
}

/**
 * Estratégia JWT para leitura do cookie httpOnly.
 * O Passport chama validate() e anexa o resultado em req.user.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      // Extrai o JWT do cookie httpOnly "access_token"
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => (req?.cookies as Record<string, string>)?.["access_token"] ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: process.env["JWT_SECRET"] ?? "",
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    if (!payload?.sub) throw new UnauthorizedException();
    return payload;
  }
}
