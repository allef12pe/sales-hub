import { NotFoundException } from "@nestjs/common";
import { ReuniaoRealizadaService } from "./reuniao-realizada.service";
import type { PrismaService } from "../prisma/prisma.service";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    lead_id: BigInt(10),
    lead_nome: "Maria Silva",
    lead_empresa: "Empresa Ltda",
    closer_nome: "Carlos",
    sdr_nome: "Ana",
    data_agendada: new Date("2024-01-15T10:00:00Z"),
    data_realizada: new Date("2024-01-15T11:00:00Z"),
    resultado: "Won",
    observacoes: "Ótima reunião",
    perfil_id: null,
    budget: null,
    authority: null,
    need: null,
    timing: null,
    personalidade: null,
    comunicacao: null,
    motivacao: null,
    gatilhos: null,
    duvidas: null,
    objecoes: null,
    pontos_conexao: null,
    concorrentes: null,
    expectativas: null,
    observacao: null,
    ja_importou: null,
    pesquisou_servicos: null,
    cargo_empresa: null,
    valor_investimento: null,
    ramo_atuacao: null,
    perfil_negocio: null,
    ...overrides,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("ReuniaoRealizadaService", () => {
  let service: ReuniaoRealizadaService;
  let mockPrisma: {
    $queryRaw: jest.Mock;
    $executeRaw: jest.Mock;
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    mockPrisma = {
      $queryRaw: jest.fn(),
      $executeRaw: jest.fn(),
      $transaction: jest.fn(),
    };
    service = new ReuniaoRealizadaService(mockPrisma as unknown as PrismaService);
  });

  // ─── findPendentes ─────────────────────────────────────────────────────────

  describe("findPendentes", () => {
    it("serializa BigInt IDs como string", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        {
          id: BigInt(1),
          lead_id: BigInt(10),
          lead_nome: "João",
          lead_empresa: "Acme",
          closer_nome: "Pedro",
          sdr_nome: "Lucia",
          data_agendada: new Date("2024-01-10T09:00:00Z"),
          data_realizada: new Date("2024-01-10T10:00:00Z"),
          resultado: "Won",
        },
      ]);

      const result = await service.findPendentes();

      expect(result.total).toBe(1);
      expect(result.data[0]?.id).toBe("1");
      expect(result.data[0]?.leadId).toBe("10");
      expect(result.data[0]?.leadNome).toBe("João");
    });

    it("retorna lista vazia se não há pendentes", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);
      const result = await service.findPendentes();
      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ─── findFeedback ──────────────────────────────────────────────────────────

  describe("findFeedback", () => {
    it("lança NotFoundException se reunião não existe", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);
      await expect(service.findFeedback("999")).rejects.toThrow(NotFoundException);
    });

    it("retorna perfil null se lead não tem perfil", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([makeRow({ perfil_id: null })]);
      const result = await service.findFeedback("1");
      expect(result.reuniaoId).toBe("1");
      expect(result.perfil).toBeNull();
    });

    it("retorna perfil preenchido quando existe", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        makeRow({
          perfil_id: BigInt(5),
          budget: true,
          authority: false,
          personalidade: "Analítico",
          comunicacao: "Visual",
        }),
      ]);

      const result = await service.findFeedback("1");
      expect(result.perfil).not.toBeNull();
      expect(result.perfil?.id).toBe("5");
      expect(result.perfil?.budget).toBe(true);
      expect(result.perfil?.personalidade).toBe("Analítico");
    });
  });

  // ─── saveFeedback ──────────────────────────────────────────────────────────

  describe("saveFeedback", () => {
    it("lança NotFoundException se reunião não existe", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);
      await expect(
        service.saveFeedback("999", { resultado: "Won" }),
      ).rejects.toThrow(NotFoundException);
    });

    it("chama $transaction para upsert de perfil", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        { lead_id: BigInt(10), closer_id: BigInt(3) },
      ]);

      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<void>) => {
        const tx = {
          $executeRaw: jest.fn().mockResolvedValue(1),
          $queryRaw: jest.fn().mockResolvedValue([]), // sem perfil existente
        };
        await fn(tx);
      });

      const result = await service.saveFeedback("1", {
        resultado: "Won",
        perfil: { budget: true, authority: true },
      });

      expect(result.ok).toBe(true);
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });
});
