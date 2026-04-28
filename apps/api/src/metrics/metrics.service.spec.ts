import { MetricsService } from "./metrics.service";
import type { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────

const mkReuniao = (statusId: bigint, dataAgendada: Date, sdrId: bigint, sdrNome: string) => ({
  statusId,
  dataAgendada,
  sdrId,
  sdr: { nome: sdrNome },
});

const jan1 = new Date("2024-01-15T10:00:00.000Z");
const jan2 = new Date("2024-01-16T10:00:00.000Z");
const jan3 = new Date("2024-01-17T10:00:00.000Z");

const reunioesFixture = [
  mkReuniao(BigInt(1), jan1, BigInt(10), "SDR Ana"),  // RA (Agendada)
  mkReuniao(BigInt(2), jan1, BigInt(10), "SDR Ana"),  // RR (Realizada)
  mkReuniao(BigInt(3), jan2, BigInt(10), "SDR Ana"),  // No-Show
  mkReuniao(BigInt(2), jan3, BigInt(20), "SDR Bob"),  // RR
  mkReuniao(BigInt(3), jan3, BigInt(20), "SDR Bob"),  // No-Show
];

// ─── Mocks ────────────────────────────────────────────────────────────────

const mockPrisma = {
  reuniao: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  usuario: {
    findFirst: jest.fn(),
  },
  won: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  lead: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  $queryRaw: jest.fn(),
};

// ─── Setup ────────────────────────────────────────────────────────────────

describe("MetricsService", () => {
  let service: MetricsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MetricsService(mockPrisma as unknown as PrismaService);
  });

  // ─── preVendasGerencial ────────────────────────────────────────────────

  describe("preVendasGerencial", () => {
    it("conta totalRA, totalRR e totalNoShow corretamente", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(reunioesFixture);

      const result = await service.preVendasGerencial({});

      // STATUS_RA = [1,2,3,5] → todas as 5 reuniões contam como RA
      // isRR = statusId===2 → 2 reuniões
      // isNoShow = statusId===3 → 2 reuniões
      expect(result.totalRA).toBe(5);
      expect(result.totalRR).toBe(2);
      expect(result.totalNoShow).toBe(2);
    });

    it("calcula taxaRR e taxaNoShow como percentuais", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(reunioesFixture);

      const result = await service.preVendasGerencial({});

      expect(result.taxaRR).toBe(40); // 2/5 = 40%
      expect(result.taxaNoShow).toBe(50); // 2/(2+2) = 50%
    });

    it("agrupa porDia com datas ordenadas", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(reunioesFixture);

      const result = await service.preVendasGerencial({});

      expect(result.porDia.length).toBeGreaterThanOrEqual(1);
      // Verifica que dias estão ordenados
      for (let i = 1; i < result.porDia.length; i++) {
        expect(result.porDia[i].data >= result.porDia[i - 1].data).toBe(true);
      }
    });

    it("agrupa porSdr com IDs corretos", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(reunioesFixture);

      const result = await service.preVendasGerencial({});

      const sdrAna = result.porSdr.find((s) => s.sdrId === "10");
      expect(sdrAna).toBeDefined();
      expect(sdrAna!.sdrNome).toBe("SDR Ana");
      expect(sdrAna!.rr).toBe(1);
    });

    it("retorna arrays vazios quando não há reuniões", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue([]);

      const result = await service.preVendasGerencial({});

      expect(result.totalRA).toBe(0);
      expect(result.porDia).toHaveLength(0);
      expect(result.porSdr).toHaveLength(0);
    });
  });

  // ─── sdrIndividual ─────────────────────────────────────────────────────

  describe("sdrIndividual", () => {
    it("retorna métricas do SDR com usuario incluído", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue({
        id: BigInt(10),
        nome: "SDR Ana",
        email: "ana@empresa.com",
        fotoUrl: null,
      });
      mockPrisma.reuniao.findMany
        .mockResolvedValueOnce([{ statusId: BigInt(2) }, { statusId: BigInt(3) }]) // mesAtual
        .mockResolvedValueOnce([
          { statusId: BigInt(2), dataAgendada: jan1 },
          { statusId: BigInt(3), dataAgendada: jan2 },
        ]); // periodo

      const result = await service.sdrIndividual("10", {});

      expect(result.usuario.id).toBe("10");
      expect(result.usuario.nome).toBe("SDR Ana");
      expect(result.mesAtual.rr).toBe(1);
      expect(result.mesAtual.noShow).toBe(1);
    });

    it("gera histórico mensal agrupado por mês", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue({ id: BigInt(10), nome: "Ana", email: null, fotoUrl: null });
      mockPrisma.reuniao.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          { statusId: BigInt(2), dataAgendada: new Date("2024-01-10") },
          { statusId: BigInt(2), dataAgendada: new Date("2024-02-10") },
        ]);

      const result = await service.sdrIndividual("10", {});

      expect(result.historicoMensal).toHaveLength(2);
      expect(result.historicoMensal[0].mes).toBe("2024-01");
      expect(result.historicoMensal[1].mes).toBe("2024-02");
    });
  });

  // ─── closerGerencial ────────────────────────────────────────────────────

  describe("closerGerencial", () => {
    const rrFixture = [
      { closerId: BigInt(20), closer: { nome: "Closer Costa" } },
      { closerId: BigInt(20), closer: { nome: "Closer Costa" } },
      { closerId: BigInt(21), closer: { nome: "Closer Lima" } },
    ];

    const wonFixture = [
      { closerId: BigInt(20), closer: { nome: "Closer Costa" }, valor: { toString: () => "15000.00" } },
      { closerId: BigInt(21), closer: { nome: "Closer Lima" }, valor: { toString: () => "8000.00" } },
    ];

    it("agrega rr e won por closer", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(rrFixture);
      mockPrisma.won.findMany.mockResolvedValue(wonFixture);

      const result = await service.closerGerencial({});

      expect(result.totalRR).toBe(3);
      expect(result.totalWon).toBe(2);
      expect(result.porCloser).toHaveLength(2);
    });

    it("calcula valorTotal e taxaWon corretamente", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue(rrFixture);
      mockPrisma.won.findMany.mockResolvedValue(wonFixture);

      const result = await service.closerGerencial({});

      const costa = result.porCloser.find((c) => c.closerId === "20");
      expect(costa).toBeDefined();
      expect(costa!.rr).toBe(2);
      expect(costa!.won).toBe(1);
      expect(costa!.valorTotal).toBe("15000.00");
      // taxaWon = 1/2 = 50%
      expect(costa!.taxaWon).toBe(50);
    });

    it("retorna zeros quando não há dados", async () => {
      mockPrisma.reuniao.findMany.mockResolvedValue([]);
      mockPrisma.won.findMany.mockResolvedValue([]);

      const result = await service.closerGerencial({});

      expect(result.totalRR).toBe(0);
      expect(result.totalWon).toBe(0);
      expect(result.porCloser).toHaveLength(0);
    });
  });

  // ─── leadsMetrics ───────────────────────────────────────────────────────

  describe("leadsMetrics", () => {
    it("conta totalPeriodo e agrupa por etapa", async () => {
      mockPrisma.lead.findMany.mockResolvedValue([
        { etapaId: BigInt(1), etapa: { nome: "Qualificado" }, campaign: "google-ads", faturamento: "500k-1M" },
        { etapaId: BigInt(1), etapa: { nome: "Qualificado" }, campaign: "google-ads", faturamento: "100-250k" },
        { etapaId: BigInt(2), etapa: { nome: "Proposta" }, campaign: "meta-ads", faturamento: "500k-1M" },
      ]);

      const result = await service.leadsMetrics({});

      expect(result.totalPeriodo).toBe(3);
      const etapa1 = result.porEtapa.find((e) => e.etapaId === "1");
      expect(etapa1).toBeDefined();
      expect(etapa1!.count).toBe(2);
      expect(etapa1!.etapaNome).toBe("Qualificado");
    });

    it("retorna top campanhas ordenadas por count", async () => {
      mockPrisma.lead.findMany.mockResolvedValue([
        { etapaId: null, etapa: null, campaign: "google", faturamento: null },
        { etapaId: null, etapa: null, campaign: "google", faturamento: null },
        { etapaId: null, etapa: null, campaign: "meta", faturamento: null },
      ]);

      const result = await service.leadsMetrics({});

      expect(result.topCampaigns[0].campaign).toBe("google");
      expect(result.topCampaigns[0].count).toBe(2);
    });
  });

  // ─── atendimento ───────────────────────────────────────────────────────

  describe("atendimento", () => {
    it("calcula taxas RA, RR e NoShow", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(100));
      mockPrisma.reuniao.count
        .mockResolvedValueOnce(BigInt(60))  // raTotal
        .mockResolvedValueOnce(BigInt(40))  // rrTotal
        .mockResolvedValueOnce(BigInt(10)); // noshowTotal
      mockPrisma.won.count.mockResolvedValue(BigInt(35));
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ avg_days: 5.2 }])
        .mockResolvedValueOnce([{ avg_days: 18.7 }]);

      const result = await service.atendimento({});

      expect(result.leadsTotal).toBe(100);
      expect(result.raTotal).toBe(60);
      expect(result.rrTotal).toBe(40);
      expect(result.noshowTotal).toBe(10);
      expect(result.taxaRA).toBe(60); // 60/100
      expect(result.taxaRR).toBe(66.7); // 40/60
      expect(result.avgLeadToRaDays).toBe(5.2);
      expect(result.avgLeadToWonDays).toBe(18.7);
    });

    it("retorna null para avg quando $queryRaw retorna vazio", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(0));
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(0));
      mockPrisma.won.count.mockResolvedValue(BigInt(0));
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ avg_days: null }])
        .mockResolvedValueOnce([{ avg_days: null }]);

      const result = await service.atendimento({});

      expect(result.avgLeadToRaDays).toBeNull();
      expect(result.avgLeadToWonDays).toBeNull();
    });
  });
});
