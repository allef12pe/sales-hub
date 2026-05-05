import { Test, type TestingModule } from "@nestjs/testing";
import type { Response } from "express";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import type { JwtPayload } from "./jwt.strategy";
import type { LoginCallbackDto } from "./dto/login-callback.dto";

// Fixture de resposta padrão do service
const mockUser = {
  id: "42",
  email: "vendedor@metodo12p.com.br",
  name: "João Vendedor",
  role: "sdr",
  avatarUrl: null,
};

describe("AuthController", () => {
  let controller: AuthController;

  const mockAuthService = {
    loginWithSupabaseToken: jest.fn().mockResolvedValue(mockUser),
    getMe: jest.fn().mockResolvedValue(mockUser),
    logout: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  // ─── POST /auth/login ──────────────────────────────────────────────────

  describe("login", () => {
    it("delega ao AuthService e retorna o usuário", async () => {
      const dto: LoginCallbackDto = {
        supabaseAccessToken: "supabase-token-abc",
      };
      const mockRes = { cookie: jest.fn() } as unknown as Response;

      const result = await controller.login(dto, mockRes);

      expect(mockAuthService.loginWithSupabaseToken).toHaveBeenCalledWith(
        "supabase-token-abc",
        mockRes,
      );
      expect(result).toEqual(mockUser);
    });
  });

  // ─── GET /auth/me ──────────────────────────────────────────────────────

  describe("me", () => {
    it("retorna o usuário do payload JWT", async () => {
      const payload: JwtPayload = {
        sub: "42",
        email: "vendedor@metodo12p.com.br",
        name: "João Vendedor",
        role: "sdr",
        authId: "supabase-uuid",
      };

      // Simula req com req.user populado pelo JwtAuthGuard
      const mockReq = { user: payload } as unknown as Request;

      const result = await controller.me(mockReq as never);

      expect(mockAuthService.getMe).toHaveBeenCalledWith("42");
      // Controller mescla `tokenExp` (Unix ts do JWT exp claim) — null se ausente no payload
      expect(result).toEqual({ ...mockUser, tokenExp: null });
    });
  });

  // ─── POST /auth/logout ─────────────────────────────────────────────────

  describe("logout", () => {
    it("chama AuthService.logout e retorna mensagem de confirmação", () => {
      const mockRes = { clearCookie: jest.fn() } as unknown as Response;

      const result = controller.logout(mockRes);

      expect(mockAuthService.logout).toHaveBeenCalledWith(mockRes);
      expect(result).toEqual({ message: "Sessão encerrada com sucesso" });
    });
  });
});
