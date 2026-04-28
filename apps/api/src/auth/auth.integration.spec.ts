/**
 * Testes de integração — Auth endpoints
 *
 * Sobe um app NestJS real (AuthModule completo) com:
 *   - PrismaService mockado (sem banco real)
 *   - Supabase mockado
 *   - JwtModule com secret fixo de teste
 *
 * Valida o fluxo HTTP completo:
 *   cookie-parser → JwtAuthGuard → Controller → Service → response
 */
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cookieParser = require("cookie-parser");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const request = require("supertest");
import { HttpExceptionFilter } from "../common/filters/http-exception.filter";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const TEST_JWT_SECRET = "integration-test-secret-32chars!!";

const dbUsuario = {
  id: BigInt(42),
  email: "vendedor@metodo12p.com.br",
  nome: "João Vendedor",
  fotoUrl: null,
  role: { nome: "sdr" },
};

const mockGetUser = jest.fn();
jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getUser: mockGetUser } }),
}));

// ─── Setup ────────────────────────────────────────────────────────────────────

describe("Auth — integração HTTP", () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const mockPrisma = {
    usuario: { findFirst: jest.fn() },
  };

  beforeAll(async () => {
    process.env["JWT_SECRET"] = TEST_JWT_SECRET;
    process.env["SUPABASE_URL"] = "https://test.supabase.co";
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test-key";

    const module = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: TEST_JWT_SECRET, signOptions: { expiresIn: "15m" } }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        JwtStrategy,
        JwtAuthGuard,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    jwtService = module.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── POST /api/auth/login ──────────────────────────────────────────────────

  describe("POST /api/auth/login", () => {
    it("retorna 201 e seta cookie access_token quando login é válido", async () => {
      mockGetUser.mockResolvedValue({ data: { user: { id: "supabase-uuid" } }, error: null });
      mockPrisma.usuario.findFirst.mockResolvedValue(dbUsuario);

      const res = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ supabaseAccessToken: "valid-token" });

      expect(res.status).toBe(200);
      expect(res.body.email).toBe("vendedor@metodo12p.com.br");
      expect(res.headers["set-cookie"]).toBeDefined();
      expect(res.headers["set-cookie"][0]).toMatch(/access_token/);
    });

    it("retorna 401 quando token Supabase é inválido", async () => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error("invalid") });

      const res = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ supabaseAccessToken: "bad-token" });

      expect(res.status).toBe(401);
    });

    it("retorna 401 quando usuário não existe no sistema", async () => {
      mockGetUser.mockResolvedValue({ data: { user: { id: "supabase-uuid" } }, error: null });
      mockPrisma.usuario.findFirst.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ supabaseAccessToken: "valid-token" });

      expect(res.status).toBe(401);
    });
  });

  // ─── GET /api/auth/me ──────────────────────────────────────────────────────

  describe("GET /api/auth/me", () => {
    it("retorna 200 com usuário quando JWT é válido", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(dbUsuario);

      const token = jwtService.sign({
        sub: "42",
        email: "vendedor@metodo12p.com.br",
        name: "João Vendedor",
        role: "sdr",
        authId: "supabase-uuid",
      });

      const res = await request(app.getHttpServer())
        .get("/api/auth/me")
        .set("Cookie", `access_token=${token}`);

      expect(res.status).toBe(200);
      expect(res.body.email).toBe("vendedor@metodo12p.com.br");
    });

    it("retorna 401 sem cookie JWT", async () => {
      const res = await request(app.getHttpServer()).get("/api/auth/me");

      expect(res.status).toBe(401);
    });

    it("retorna 401 com JWT expirado ou inválido", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/auth/me")
        .set("Cookie", "access_token=token.invalido.aqui");

      expect(res.status).toBe(401);
    });
  });

  // ─── POST /api/auth/logout ─────────────────────────────────────────────────

  describe("POST /api/auth/logout", () => {
    it("retorna 201 e limpa o cookie", async () => {
      const token = jwtService.sign({
        sub: "42",
        email: "vendedor@metodo12p.com.br",
        name: "João Vendedor",
        role: "sdr",
        authId: "supabase-uuid",
      });

      const res = await request(app.getHttpServer())
        .post("/api/auth/logout")
        .set("Cookie", `access_token=${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Sessão encerrada com sucesso");
      // Cookie limpo: Max-Age=0 ou Expires em passado
      const cookie = res.headers["set-cookie"]?.[0] ?? "";
      expect(cookie).toMatch(/access_token=;|Max-Age=0/);
    });
  });
});
