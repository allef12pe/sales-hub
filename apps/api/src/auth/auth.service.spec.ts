import { Test } from "@nestjs/testing";
import { JwtService } from "@nestjs/jwt";
import { UnauthorizedException } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { PrismaService } from "../prisma/prisma.service";

// Mock do @supabase/supabase-js antes de qualquer import que o use
const mockGetUser = jest.fn();
jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
  }),
}));

// Fixture reutilizável de usuário do Supabase
const supabaseUser = { id: "supabase-uuid-123" };

// Fixture reutilizável de Usuario do banco
const dbUsuario = {
  id: BigInt(42),
  email: "vendedor@metodo12p.com.br",
  nome: "João Vendedor",
  fotoUrl: null,
  role: { nome: "sdr" },
};

describe("AuthService", () => {
  let service: AuthService;

  const mockPrisma = {
    usuario: {
      findFirst: jest.fn(),
    },
  };

  const mockJwt = {
    sign: jest.fn().mockReturnValue("fake.jwt.token"),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: mockJwt },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // ─── loginWithSupabaseToken ────────────────────────────────────────────

  describe("loginWithSupabaseToken", () => {
    it("retorna UserResponse e seta cookie httpOnly quando token é válido", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: supabaseUser },
        error: null,
      });
      mockPrisma.usuario.findFirst.mockResolvedValue(dbUsuario);

      const mockRes = { cookie: jest.fn() } as unknown as Response;

      const result = await service.loginWithSupabaseToken(
        "valid-supabase-token",
        mockRes,
      );

      expect(result).toEqual({
        id: "42",
        email: "vendedor@metodo12p.com.br",
        name: "João Vendedor",
        role: "sdr",
        avatarUrl: null,
      });

      expect(mockRes.cookie).toHaveBeenCalledWith(
        "access_token",
        "fake.jwt.token",
        expect.objectContaining({ httpOnly: true, sameSite: "lax" }),
      );
    });

    it("lança UnauthorizedException quando Supabase retorna erro", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: null },
        error: new Error("invalid_token"),
      });

      await expect(
        service.loginWithSupabaseToken("bad-token", {} as Response),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("lança UnauthorizedException quando usuário não existe no sistema", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: supabaseUser },
        error: null,
      });
      mockPrisma.usuario.findFirst.mockResolvedValue(null);

      await expect(
        service.loginWithSupabaseToken("valid-token", {} as Response),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // ─── getMe ─────────────────────────────────────────────────────────────

  describe("getMe", () => {
    it("retorna UserResponse para userId válido", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue({
        ...dbUsuario,
        role: { nome: "closer" },
      });

      const result = await service.getMe("42");

      expect(result.id).toBe("42");
      expect(result.role).toBe("closer");
      expect(result.email).toBe("vendedor@metodo12p.com.br");
    });

    it("lança UnauthorizedException quando usuário não é encontrado", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(null);

      await expect(service.getMe("999")).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  // ─── logout ────────────────────────────────────────────────────────────

  describe("logout", () => {
    it("chama clearCookie com o nome correto do cookie", () => {
      const mockRes = { clearCookie: jest.fn() } as unknown as Response;

      service.logout(mockRes);

      expect(mockRes.clearCookie).toHaveBeenCalledWith(
        "access_token",
        expect.objectContaining({ httpOnly: true }),
      );
    });
  });
});
