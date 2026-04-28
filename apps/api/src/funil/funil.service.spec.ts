import { Test } from "@nestjs/testing";
import { FunilService } from "./funil.service";
import { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  $queryRaw: jest.fn(),
  $executeRaw: jest.fn(),
  $transaction: jest.fn(),
};

describe("FunilService", () => {
  let service: FunilService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        FunilService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(FunilService);
    jest.clearAllMocks();
  });

  // ── Lead statuses ──────────────────────────────────────────────────────────

  describe("listLeadStatuses", () => {
    it("retorna lista serializada com id como string", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        { id: BigInt(1), status: "Novo", ordem: 1, descricao: null },
        { id: BigInt(2), status: "Qualificado", ordem: 2, descricao: "Lead ok" },
      ]);
      const result = await service.listLeadStatuses();
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({ id: "1", status: "Novo", ordem: 1, descricao: null });
      expect(result.data[1]).toEqual({ id: "2", status: "Qualificado", ordem: 2, descricao: "Lead ok" });
    });
  });

  describe("createLeadStatus", () => {
    it("calcula próxima ordem e insere", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ max_ordem: 3 }]) // max ordem
        .mockResolvedValueOnce([{ id: BigInt(4), status: "Novo", ordem: 4, descricao: null }]); // insert result
      const result = await service.createLeadStatus("Novo");
      expect(result.id).toBe("4");
      expect(result.status).toBe("Novo");
    });
  });

  describe("reorderLeadStatuses", () => {
    it("executa UPDATE para cada id na transação", async () => {
      mockPrisma.$transaction.mockImplementation(async (cb) => {
        const txMock = { $executeRaw: jest.fn() };
        await cb(txMock);
        expect(txMock.$executeRaw).toHaveBeenCalledTimes(3);
      });
      await service.reorderLeadStatuses(["1", "2", "3"]);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  // ── Reuniao statuses ───────────────────────────────────────────────────────

  describe("listReuniaoStatuses", () => {
    it("retorna lista de reuniao statuses", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        { id: BigInt(1), label: "Agendada", ordem: 1 },
      ]);
      const result = await service.listReuniaoStatuses();
      expect(result.data[0]).toEqual({ id: "1", label: "Agendada", ordem: 1 });
    });
  });

  // ── Won statuses ───────────────────────────────────────────────────────────

  describe("listWonStatuses", () => {
    it("retorna lista de won statuses", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        { id: BigInt(1), nome: "Fechado", ordem: 1 },
      ]);
      const result = await service.listWonStatuses();
      expect(result.data[0]).toEqual({ id: "1", nome: "Fechado", ordem: 1 });
    });
  });
});
