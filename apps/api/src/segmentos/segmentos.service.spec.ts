import { Test } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { SegmentosService } from "./segmentos.service";
import { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  $queryRaw: jest.fn(),
  $executeRaw: jest.fn(),
  $transaction: jest.fn(),
};

describe("SegmentosService", () => {
  let service: SegmentosService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SegmentosService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(SegmentosService);
    jest.clearAllMocks();
  });

  // ── list ──────────────────────────────────────────────────────────────────

  describe("list", () => {
    it("retorna lista de segmentos serializados", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        { id: BigInt(1), nome: "Importadores", descricao: null, entidade_tipo: "lead", ativo: true },
        { id: BigInt(2), nome: "PME", descricao: "Pequenas empresas", entidade_tipo: "lead", ativo: false },
      ]);

      const result = await service.list();
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({ id: "1", nome: "Importadores", descricao: null, entidadeTipo: "lead", ativo: true });
      expect(result.data[1]!.id).toBe("2");
    });
  });

  // ── findOne ───────────────────────────────────────────────────────────────

  describe("findOne", () => {
    it("lança NotFoundException se não encontrado", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([]);
      await expect(service.findOne("999")).rejects.toThrow(NotFoundException);
    });

    it("retorna segmento com grupos e condicoes", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(1), nome: "Seg", descricao: null, entidade_tipo: "lead", ativo: true }])
        .mockResolvedValueOnce([{ id: BigInt(10), segmento_id: BigInt(1), ordem: 0 }]) // grupos
        .mockResolvedValueOnce([{ id: BigInt(100), grupo_id: BigInt(10), atributo_id: BigInt(5), operador: "=", valor: "ok" }]); // condicoes

      const result = await service.findOne("1");
      expect(result.id).toBe("1");
      expect(result.grupos).toHaveLength(1);
      expect(result.grupos[0]!.condicoes[0]!.atributoId).toBe("5");
    });
  });

  // ── listAtributos ─────────────────────────────────────────────────────────

  describe("listAtributos", () => {
    it("retorna atributos para tipo especificado", async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: BigInt(1),
          code: "faturamento",
          label: "Faturamento",
          entidade_tipo: "lead",
          dado_tipo: "enum",
          operadores: ["=", "!="],
          opcoes: [{ valor: "500k-1M", label: "500k–1M" }],
        },
      ]);

      const result = await service.listAtributos("lead");
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual({
        id: "1",
        code: "faturamento",
        label: "Faturamento",
        dadoTipo: "enum",
        operadores: ["=", "!="],
        opcoes: [{ valor: "500k-1M", label: "500k–1M" }],
      });
    });
  });

  // ── create ────────────────────────────────────────────────────────────────

  describe("create", () => {
    it("insere segmento com grupos via transaction", async () => {
      mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => {
        const txMock = {
          $queryRaw: jest.fn()
            .mockResolvedValueOnce([{ id: BigInt(1), nome: "Seg", descricao: null, entidade_tipo: "lead", ativo: true }])
            .mockResolvedValueOnce([{ id: BigInt(10), segmento_id: BigInt(1), ordem: 0 }]),
          $executeRaw: jest.fn(),
        };
        return cb(txMock as unknown as typeof mockPrisma);
      });

      const result = await service.create({
        nome: "Seg",
        entidadeTipo: "lead",
        ativo: true,
        grupos: [{ ordem: 0, condicoes: [{ atributoId: "5", operador: "=", valor: "ok" }] }],
      });

      expect(result.id).toBe("1");
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  // ── remove ────────────────────────────────────────────────────────────────

  describe("remove", () => {
    it("deleta segmento + grupos + condicoes via transaction", async () => {
      mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<void>) => {
        const txMock = { $executeRaw: jest.fn() };
        await cb(txMock as unknown as typeof mockPrisma);
        expect(txMock.$executeRaw).toHaveBeenCalledTimes(3);
      });

      await service.remove("1");
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });
});
