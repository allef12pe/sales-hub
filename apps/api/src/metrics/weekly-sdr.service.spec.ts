import { WeeklySdrService } from "./weekly-sdr.service";
import type { PrismaService } from "../prisma/prisma.service";
import type { NutshellRpcService } from "../nutshell/nutshell-rpc.service";
import type { NutshellRestService } from "../nutshell/nutshell-rest.service";
import type { NutshellConstantsService } from "../nutshell/nutshell-constants.service";

const mockPrisma = {
  usuario: { findMany: jest.fn() },
  $queryRaw: jest.fn(),
};

const mockRpc = {
  countActivitiesByUser: jest.fn(),
};

const mockRest = {
  countLeadsInMilestone: jest.fn(),
  countLeadsInMilestoneByTag: jest.fn(),
};

const mockConstants = {
  getWeeklyMilestoneIds: jest.fn(),
  getWeeklyActivityTypeIds: jest.fn(),
  getTagIdByName: jest.fn(),
};

describe("WeeklySdrService", () => {
  let service: WeeklySdrService;
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new WeeklySdrService(
      mockPrisma as unknown as PrismaService,
      mockRpc as unknown as NutshellRpcService,
      mockRest as unknown as NutshellRestService,
      mockConstants as unknown as NutshellConstantsService,
    );
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  // ── Sem SDRs ─────────────────────────────────────────────────────

  it("retorna [] quando nenhum SDR encontrado", async () => {
    mockPrisma.usuario.findMany.mockResolvedValue([]);
    const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
    expect(result).toEqual([]);
  });

  // ── Sem credenciais Nutshell ─────────────────────────────────────

  it("pula Nutshell silenciosamente quando env vars ausentes", async () => {
    delete process.env["NUTSHELL_API_KEY"];
    delete process.env["NUTSHELL_USER_EMAIL"];

    mockPrisma.usuario.findMany.mockResolvedValue([
      { id: BigInt(1), nome: "Agatha", nutshellId: BigInt(100) },
    ]);
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      sdrId: "1",
      nome: "Agatha",
      newLeads: 0,
      tentativas: 0,
      ra: 0,
      rr: 0,
      noShow: 0,
      vaiFechar: 0,
      won: 0,
    });
    expect(mockRpc.countActivitiesByUser).not.toHaveBeenCalled();
  });

  // ── Filtro sdrIds ────────────────────────────────────────────────

  it("filtra Prisma por sdrIds quando fornecidos", async () => {
    mockPrisma.usuario.findMany.mockResolvedValue([]);
    await service.weeklyMetrics("2026-04-27", "2026-05-03", ["10", "20"]);

    const where = mockPrisma.usuario.findMany.mock.calls[0][0].where;
    expect(where.id).toEqual({ in: [BigInt(10), BigInt(20)] });
  });

  // ── Metrics integration ──────────────────────────────────────────

  describe("com Nutshell credentials configuradas", () => {
    beforeEach(() => {
      process.env["NUTSHELL_API_KEY"] = "test";
      process.env["NUTSHELL_USER_EMAIL"] = "test@x.com";

      mockPrisma.usuario.findMany.mockResolvedValue([
        { id: BigInt(1), nome: "Agatha Fajardo", nutshellId: BigInt(100) },
      ]);
      mockPrisma.$queryRaw.mockResolvedValue([{ sdr_id: BigInt(100), cnt: BigInt(5) }]);

      mockConstants.getWeeklyMilestoneIds.mockResolvedValue({
        semResposta: 263,
        lixeira: 315,
        repescagem: 271,
        vaiAgendar: 879,
        vaiFechar: 311,
      });
      mockConstants.getWeeklyActivityTypeIds.mockResolvedValue({
        newLead: 87,
        tentativas: [351, 355, 359],
        reuniaoAgendada: 295,
        reuniaoRealizada: 347,
        noShow: 155,
      });
    });

    it("agrega métricas de RPC + REST + Prisma wons", async () => {
      // Activities (RPC) — chamados em paralelo: newLead, tentativas, RA, RR, noShow
      mockRpc.countActivitiesByUser
        .mockResolvedValueOnce(10) // newLead
        .mockResolvedValueOnce(50) // tentativas
        .mockResolvedValueOnce(8)  // RA
        .mockResolvedValueOnce(6)  // RR
        .mockResolvedValueOnce(2); // noShow
      // Milestones (REST) — paralelo: semResposta, lixeira, repescagem, vaiAgendar
      mockRest.countLeadsInMilestone
        .mockResolvedValueOnce(3) // semResposta
        .mockResolvedValueOnce(1) // lixeira
        .mockResolvedValueOnce(2) // repescagem
        .mockResolvedValueOnce(4); // vaiAgendar
      // vaiFechar via tag
      mockConstants.getTagIdByName.mockResolvedValue(500);
      mockRest.countLeadsInMilestoneByTag.mockResolvedValue(7);

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        sdrId: "1",
        nome: "Agatha Fajardo",
        newLeads: 10,
        tentativas: 50,
        ra: 8,
        rr: 6,
        noShow: 2,
        semResposta: 3,
        lixeira: 1,
        repescagem: 2,
        vaiAgendar: 4,
        vaiFechar: 7,
        won: 5,
        error: null,
      });
    });

    it("captura field error quando uma métrica falha (zera só ela)", async () => {
      // newLead falha, resto OK
      mockRpc.countActivitiesByUser
        .mockRejectedValueOnce(new Error("timeout"))
        .mockResolvedValueOnce(50)
        .mockResolvedValueOnce(8)
        .mockResolvedValueOnce(6)
        .mockResolvedValueOnce(2);
      mockRest.countLeadsInMilestone.mockResolvedValue(0);
      mockConstants.getTagIdByName.mockResolvedValue(null);

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(result[0].newLeads).toBe(0);
      expect(result[0].tentativas).toBe(50); // outras passaram
      expect(result[0].fieldErrors).toMatchObject({ newLead: "timeout" });
    });

    it("vaiFechar = 0 quando tag do SDR não existe", async () => {
      mockRpc.countActivitiesByUser.mockResolvedValue(0);
      mockRest.countLeadsInMilestone.mockResolvedValue(0);
      mockConstants.getTagIdByName.mockResolvedValue(null);

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(result[0].vaiFechar).toBe(0);
      expect(mockRest.countLeadsInMilestoneByTag).not.toHaveBeenCalled();
    });

    it("captura erro de tag lookup em fieldErrors mas mantém outras métricas", async () => {
      mockRpc.countActivitiesByUser.mockResolvedValue(0);
      mockRest.countLeadsInMilestone.mockResolvedValue(0);
      mockConstants.getTagIdByName.mockRejectedValue(new Error("RPC down"));

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(result[0].vaiFechar).toBe(0);
      expect(result[0].fieldErrors?.vaiFechar).toMatch(/RPC down/);
    });

    it("activity type ausente (null) → métrica zerada sem chamar API", async () => {
      mockConstants.getWeeklyActivityTypeIds.mockResolvedValue({
        newLead: null,
        tentativas: [],
        reuniaoAgendada: null,
        reuniaoRealizada: null,
        noShow: null,
      });
      mockRest.countLeadsInMilestone.mockResolvedValue(0);
      mockConstants.getTagIdByName.mockResolvedValue(null);

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(mockRpc.countActivitiesByUser).not.toHaveBeenCalled();
      expect(result[0]).toMatchObject({
        newLeads: 0,
        tentativas: 0,
        ra: 0,
        rr: 0,
        noShow: 0,
      });
    });

    it("error de toda integração Nutshell vai pra row.error mas WON ainda preenche", async () => {
      // Faz constants jogar exceção pra simular falha geral antes do mapWithConcurrency
      mockConstants.getWeeklyActivityTypeIds.mockRejectedValue(new Error("Nutshell down"));
      mockConstants.getWeeklyMilestoneIds.mockRejectedValue(new Error("Nutshell down"));

      const result = await service.weeklyMetrics("2026-04-27", "2026-05-03");
      expect(result[0].error).toMatch(/Nutshell down/);
      expect(result[0].won).toBe(5); // Prisma já tinha buscado
      expect(result[0].newLeads).toBe(0);
    });
  });
});
