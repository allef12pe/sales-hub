import { NotFoundException } from "@nestjs/common";
import { VendasService } from "./vendas.service";
import type { PrismaService } from "../prisma/prisma.service";
import type { Prisma } from "@prisma/client";

// ─── Fixtures ─────────────────────────────────────────────────────────────

const dbWonBase = {
  id: BigInt(1),
  createdAt: new Date("2024-01-15T10:00:00.000Z"),
  updatedAt: new Date("2024-01-16T10:00:00.000Z"),
  sdrId: BigInt(30),
  closerId: BigInt(20),
  creatorId: BigInt(5),
  ownerId: BigInt(5),
  leadId: "uuid-lead-10",
  leadNumber: BigInt(42),
  valor: { toString: () => "15000.00" } as unknown as Prisma.Decimal,
  produto: "Produto Premium",
  sinal: false,
  dataWon: new Date("2024-02-10T00:00:00.000Z"),
  activityNutshellId: null,
  deletado: false,
  lead: { nome: "João Empresário", empresa: "Empresa Ltda" },
  sdr: { nome: "SDR Silva" },
  closer: { nome: "Closer Costa" },
};

// ─── Mocks ────────────────────────────────────────────────────────────────

const mockPrisma = {
  won: {
    count: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
  },
};

// ─── Setup ────────────────────────────────────────────────────────────────

describe("VendasService", () => {
  let service: VendasService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new VendasService(mockPrisma as unknown as PrismaService);
  });

  // ─── findMany ─────────────────────────────────────────────────────────

  describe("findMany", () => {
    it("retorna lista paginada com total e totalPages corretos", async () => {
      mockPrisma.won.count.mockResolvedValue(BigInt(48));
      mockPrisma.won.findMany.mockResolvedValue([dbWonBase]);

      const result = await service.findMany({ page: 1, pageSize: 24 });

      expect(result.total).toBe(48);
      expect(result.totalPages).toBe(2);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe("1");
    });

    it("mapeia corretamente campos do lead, sdr e closer", async () => {
      mockPrisma.won.count.mockResolvedValue(BigInt(1));
      mockPrisma.won.findMany.mockResolvedValue([dbWonBase]);

      const { data } = await service.findMany({ page: 1, pageSize: 24 });

      expect(data[0].leadNome).toBe("João Empresário");
      expect(data[0].leadEmpresa).toBe("Empresa Ltda");
      expect(data[0].sdrNome).toBe("SDR Silva");
      expect(data[0].closerNome).toBe("Closer Costa");
    });

    it("serializa BigInt IDs e Decimal valor como string", async () => {
      mockPrisma.won.count.mockResolvedValue(BigInt(1));
      mockPrisma.won.findMany.mockResolvedValue([dbWonBase]);

      const { data } = await service.findMany({ page: 1, pageSize: 24 });

      expect(typeof data[0].id).toBe("string");
      expect(data[0].id).toBe("1");
      expect(data[0].leadNumber).toBe("42");
      expect(data[0].valor).toBe("15000.00");
    });

    it("aplica filtro de search via lead.nome e empresa", async () => {
      mockPrisma.won.count.mockResolvedValue(BigInt(0));
      mockPrisma.won.findMany.mockResolvedValue([]);

      await service.findMany({ page: 1, pageSize: 24, search: "João" });

      const whereArg = mockPrisma.won.findMany.mock.calls[0][0].where;
      expect(whereArg.OR).toBeDefined();
      expect(whereArg.OR[0].lead.nome.contains).toBe("João");
    });

    it("calcula skip correto para paginação", async () => {
      mockPrisma.won.count.mockResolvedValue(BigInt(100));
      mockPrisma.won.findMany.mockResolvedValue([]);

      await service.findMany({ page: 3, pageSize: 24 });

      const callArgs = mockPrisma.won.findMany.mock.calls[0][0];
      expect(callArgs.skip).toBe(48);
      expect(callArgs.take).toBe(24);
    });
  });

  // ─── findById ─────────────────────────────────────────────────────────

  describe("findById", () => {
    it("retorna venda completa pelo id", async () => {
      mockPrisma.won.findFirst.mockResolvedValue(dbWonBase);

      const result = await service.findById("1");

      expect(result.id).toBe("1");
      expect(result.closerId).toBe("20");
      expect(result.sdrId).toBe("30");
      expect(result.leadId).toBe("uuid-lead-10");
    });

    it("serializa valor como string", async () => {
      mockPrisma.won.findFirst.mockResolvedValue(dbWonBase);

      const result = await service.findById("1");

      expect(result.valor).toBe("15000.00");
    });

    it("lança NotFoundException quando venda não existe", async () => {
      mockPrisma.won.findFirst.mockResolvedValue(null);

      await expect(service.findById("999")).rejects.toThrow(NotFoundException);
    });

    it("busca com deletado: false e filtra lead órfão", async () => {
      mockPrisma.won.findFirst.mockResolvedValue(dbWonBase);

      await service.findById("1");

      const whereArg = mockPrisma.won.findFirst.mock.calls[0][0].where;
      expect(whereArg.deletado).toBe(false);
      expect(whereArg.id).toBe(BigInt(1));
      expect(whereArg.lead).toBeDefined();
    });
  });
});
