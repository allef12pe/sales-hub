/**
 * Testes de integração — Leads endpoints
 *
 * Valida que:
 *   - JwtAuthGuard bloqueia requisições sem cookie
 *   - Query params são parseados e repassados ao service
 *   - Validação de formato (leadNumber numérico) é feita pelo controller
 *   - Erros do service (NotFoundException) viram respostas HTTP corretas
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
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";
import { JwtStrategy } from "../auth/jwt.strategy";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const TEST_JWT_SECRET = "integration-test-secret-32chars!!";

const mockListResponse = {
  data: [
    {
      id: "1",
      leadNumber: "42",
      nome: "João Empresário",
      email: "joao@empresa.com",
      telefone: null,
      empresa: "Empresa Ltda",
      faturamento: null,
      source: "google",
      campaign: null,
      possui100k: null,
      sdrName: null,
      status: { id: "1", status: "Novo", ordem: 1, descricao: null },
      etapa: null,
      tags: [],
      createdAt: "2024-01-15T10:00:00.000Z",
      updatedAt: null,
    },
  ],
  page: 1,
  pageSize: 25,
  total: 1,
  totalPages: 1,
};

const mockLeadDetail = {
  ...mockListResponse.data[0],
  sourceTag: null,
  pagina: null,
  duplicado: null,
  sdrId: null,
  closerId: null,
  assigneeId: null,
  creatorId: null,
};

// ─── Setup ────────────────────────────────────────────────────────────────────

describe("Leads — integração HTTP", () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let authCookie: string;

  const mockLeadsService = {
    findMany: jest.fn().mockResolvedValue(mockListResponse),
    findByLeadNumber: jest.fn().mockResolvedValue(mockLeadDetail),
  };

  beforeAll(async () => {
    process.env["JWT_SECRET"] = TEST_JWT_SECRET;

    const module = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: TEST_JWT_SECRET, signOptions: { expiresIn: "15m" } }),
      ],
      controllers: [LeadsController],
      providers: [
        { provide: LeadsService, useValue: mockLeadsService },
        { provide: PrismaService, useValue: {} },
        JwtStrategy,
        JwtAuthGuard,
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    jwtService = module.get(JwtService);

    // Gera cookie de autenticação reutilizável para os testes
    const token = jwtService.sign({
      sub: "42",
      email: "vendedor@metodo12p.com.br",
      name: "João Vendedor",
      role: "sdr",
      authId: "supabase-uuid",
    });
    authCookie = `access_token=${token}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockLeadsService.findMany.mockResolvedValue(mockListResponse);
    mockLeadsService.findByLeadNumber.mockResolvedValue(mockLeadDetail);
  });

  // ─── GET /api/leads ────────────────────────────────────────────────────────

  describe("GET /api/leads", () => {
    it("retorna 401 sem cookie JWT", async () => {
      const res = await request(app.getHttpServer()).get("/api/leads");
      expect(res.status).toBe(401);
    });

    it("retorna 200 com lista quando autenticado", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/leads")
        .set("Cookie", authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.total).toBe(1);
    });

    it("passa search para o service quando fornecido", async () => {
      await request(app.getHttpServer())
        .get("/api/leads?search=João")
        .set("Cookie", authCookie);

      expect(mockLeadsService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ search: "João" }),
      );
    });

    it("retorna 400 para query params inválidos (page=abc)", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/leads?page=abc")
        .set("Cookie", authCookie);

      expect(res.status).toBe(400);
    });

    it("usa page e pageSize defaults quando não fornecidos", async () => {
      await request(app.getHttpServer())
        .get("/api/leads")
        .set("Cookie", authCookie);

      expect(mockLeadsService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 25 }),
      );
    });
  });

  // ─── GET /api/leads/:leadNumber ────────────────────────────────────────────

  describe("GET /api/leads/:leadNumber", () => {
    it("retorna 401 sem cookie JWT", async () => {
      const res = await request(app.getHttpServer()).get("/api/leads/42");
      expect(res.status).toBe(401);
    });

    it("retorna 200 com detalhe do lead quando autenticado", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/leads/42")
        .set("Cookie", authCookie);

      expect(res.status).toBe(200);
      expect(res.body.leadNumber).toBe("42");
    });

    it("retorna 400 para leadNumber não numérico", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/leads/abc")
        .set("Cookie", authCookie);

      expect(res.status).toBe(400);
    });

    it("retorna 404 quando lead não existe", async () => {
      const { NotFoundException } = await import("@nestjs/common");
      mockLeadsService.findByLeadNumber.mockRejectedValue(
        new NotFoundException("Lead #999 não encontrado"),
      );

      const res = await request(app.getHttpServer())
        .get("/api/leads/999")
        .set("Cookie", authCookie);

      expect(res.status).toBe(404);
    });
  });
});
