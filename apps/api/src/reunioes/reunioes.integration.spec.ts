/**
 * Testes de integração — Reunioes endpoints
 *
 * Valida o fluxo HTTP completo com NestJS real + Prisma mockado.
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
import { ReunioesController } from "./reunioes.controller";
import { ReunioesService } from "./reunioes.service";
import { ReuniaoRealizadaService } from "./reuniao-realizada.service";
import { JwtStrategy } from "../auth/jwt.strategy";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────

const TEST_JWT_SECRET = "integration-test-secret-32chars!!";

const mockSummary = {
  id: "1",
  dataAgendada: "2024-02-01T14:00:00.000Z",
  dataFinalAgendada: "2024-02-01T15:00:00.000Z",
  dataRealizada: null,
  resultado: null,
  observacoes: null,
  statusId: "3",
  linkReuniao: null,
  leadNumber: "42",
  duracao: null,
  leadNome: "João Empresário",
  leadEmail: "joao@empresa.com",
  leadEmpresa: "Empresa Ltda",
  closerNome: "Closer Costa",
  sdrNome: "SDR Silva",
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: null,
};

const mockListResponse = {
  data: [mockSummary],
  page: 1,
  pageSize: 24,
  total: 1,
  totalPages: 1,
};

const mockDetail = {
  ...mockSummary,
  leadId: "10",
  closerId: "20",
  sdrId: "30",
  creatorId: "5",
  linkGravacao: null,
  linkTranscricao: null,
};

// ─── Setup ────────────────────────────────────────────────────────────────

describe("Reunioes — integração HTTP", () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let authCookie: string;

  const mockReunioesService = {
    findMany: jest.fn().mockResolvedValue(mockListResponse),
    findById: jest.fn().mockResolvedValue(mockDetail),
  };

  const mockReuniaoRealizadaService = {
    findPendentes: jest.fn().mockResolvedValue({ data: [], total: 0 }),
    findFeedback: jest.fn().mockResolvedValue(null),
    saveFeedback: jest.fn().mockResolvedValue({ ok: true }),
  };

  beforeAll(async () => {
    process.env["JWT_SECRET"] = TEST_JWT_SECRET;

    const module = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: TEST_JWT_SECRET, signOptions: { expiresIn: "15m" } }),
      ],
      controllers: [ReunioesController],
      providers: [
        { provide: ReunioesService, useValue: mockReunioesService },
        { provide: ReuniaoRealizadaService, useValue: mockReuniaoRealizadaService },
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
    const token = jwtService.sign({ sub: "42", email: "test@test.com", role: "sdr" });
    authCookie = `access_token=${token}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockReunioesService.findMany.mockResolvedValue(mockListResponse);
    mockReunioesService.findById.mockResolvedValue(mockDetail);
  });

  // ─── GET /api/reunioes ─────────────────────────────────────────────────

  describe("GET /api/reunioes", () => {
    it("retorna 401 sem cookie JWT", async () => {
      const res = await request(app.getHttpServer()).get("/api/reunioes");
      expect(res.status).toBe(401);
    });

    it("retorna 200 com lista quando autenticado", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/reunioes")
        .set("Cookie", authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0].leadNome).toBe("João Empresário");
    });

    it("passa search para o service quando fornecido", async () => {
      await request(app.getHttpServer())
        .get("/api/reunioes?search=João")
        .set("Cookie", authCookie);

      expect(mockReunioesService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ search: "João" }),
      );
    });

    it("usa page e pageSize defaults quando não fornecidos", async () => {
      await request(app.getHttpServer())
        .get("/api/reunioes")
        .set("Cookie", authCookie);

      expect(mockReunioesService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 24 }),
      );
    });

    it("retorna 400 para query params inválidos (page=abc)", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/reunioes?page=abc")
        .set("Cookie", authCookie);

      expect(res.status).toBe(400);
    });
  });

  // ─── GET /api/reunioes/:id ─────────────────────────────────────────────

  describe("GET /api/reunioes/:id", () => {
    it("retorna 401 sem cookie JWT", async () => {
      const res = await request(app.getHttpServer()).get("/api/reunioes/1");
      expect(res.status).toBe(401);
    });

    it("retorna 200 com detalhe da reunião quando autenticado", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/reunioes/1")
        .set("Cookie", authCookie);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe("1");
      expect(res.body.leadId).toBe("10");
      expect(res.body.leadNome).toBe("João Empresário");
    });

    it("retorna 400 para id não numérico", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/reunioes/abc")
        .set("Cookie", authCookie);

      expect(res.status).toBe(400);
    });

    it("retorna 404 quando reunião não existe", async () => {
      const { NotFoundException } = await import("@nestjs/common");
      mockReunioesService.findById.mockRejectedValue(
        new NotFoundException("Reunião #999 não encontrada"),
      );

      const res = await request(app.getHttpServer())
        .get("/api/reunioes/999")
        .set("Cookie", authCookie);

      expect(res.status).toBe(404);
    });
  });
});
