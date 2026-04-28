import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import { PermissoesService } from "./permissoes.service";
import { PrismaService } from "../prisma/prisma.service";

const mockPermissaoRows = [
  { id: BigInt(1), usuario_id: BigInt(10), segmento_id: null, time_id: null, role_id: null, escopo: "proprio", relacao_tipo: "none" },
  { id: BigInt(2), usuario_id: BigInt(11), segmento_id: null, time_id: BigInt(1), role_id: null, escopo: "time", relacao_tipo: "none" },
];

const mockSegmentoRows = [
  { id: BigInt(1), nome: "Importadores", descricao: null, entidade_tipo: "lead", ativo: true },
  { id: BigInt(2), nome: "PME", descricao: "Pequenas e médias empresas", entidade_tipo: "lead", ativo: true },
];

const mockPrisma = {
  $queryRaw: jest.fn(),
  $executeRaw: jest.fn(),
  $transaction: jest.fn(async (fn: (tx: typeof mockPrisma) => Promise<void>) => fn(mockPrisma)),
};

describe("PermissoesService", () => {
  let service: PermissoesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissoesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PermissoesService>(PermissoesService);
    jest.clearAllMocks();
  });

  // ── listByTipo ──────────────────────────────────────────────────────────────

  describe("listByTipo", () => {
    it("retorna permissões mapeadas com strings", async () => {
      mockPrisma.$queryRaw.mockResolvedValue(mockPermissaoRows);

      const result = await service.listByTipo("lead.criar");

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        id: "1",
        usuarioId: "10",
        segmentoId: null,
        timeId: null,
        roleId: null,
        escopo: "proprio",
        relacaoTipo: "none",
      });
      expect(result.data[1].timeId).toBe("1");
    });

    it("retorna lista vazia quando não há permissões", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);
      const result = await service.listByTipo("lead.deletar");
      expect(result.data).toHaveLength(0);
    });
  });

  // ── batch ───────────────────────────────────────────────────────────────────

  describe("batch", () => {
    it("executa deletes e upserts em transação", async () => {
      await service.batch({
        permissao: "lead.criar",
        deleteIds: ["1", "2"],
        upsert: [
          { usuarioId: "10", escopo: "proprio", relacaoTipo: "none" },
          { usuarioId: "11", escopo: "time", relacaoTipo: "none", timeId: "2" },
        ],
      });

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.$executeRaw).toHaveBeenCalledTimes(3); // 1 delete + 2 inserts
    });

    it("não executa delete quando deleteIds está vazio", async () => {
      await service.batch({
        permissao: "lead.ver",
        deleteIds: [],
        upsert: [{ usuarioId: "10", escopo: "proprio", relacaoTipo: "none" }],
      });

      // Apenas 1 insert, nenhum delete
      expect(mockPrisma.$executeRaw).toHaveBeenCalledTimes(1);
    });
  });

  // ── listSegmentos ───────────────────────────────────────────────────────────

  describe("listSegmentos", () => {
    it("retorna segmentos mapeados com strings", async () => {
      mockPrisma.$queryRaw.mockResolvedValue(mockSegmentoRows);

      const result = await service.listSegmentos();

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        id: "1",
        nome: "Importadores",
        descricao: null,
        entidadeTipo: "lead",
        ativo: true,
      });
      expect(result.data[1].descricao).toBe("Pequenas e médias empresas");
    });
  });
});
