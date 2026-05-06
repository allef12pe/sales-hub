import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { MetasService } from "./metas.service";
import type { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  meta: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

function fakeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    granularidade: "mensal",
    metrica: "won",
    usuarioId: null,
    timeId: null,
    roleId: null,
    periodoInicio: new Date("2026-05-01"),
    periodoFim: new Date("2026-05-31"),
    valor: { toString: () => "100" },
    ativo: true,
    nivel: 1,
    escopo: "global",
    createdAt: new Date(),
    updatedAt: new Date(),
    usuario: null,
    time: null,
    role: null,
    ...overrides,
  };
}

describe("MetasService", () => {
  let service: MetasService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MetasService(mockPrisma as unknown as PrismaService);
  });

  // ── list ─────────────────────────────────────────────────────────────

  describe("list", () => {
    it("retorna metas serializadas com escopo da coluna generated", async () => {
      mockPrisma.meta.findMany.mockResolvedValue([fakeRow()]);
      const result = await service.list({});
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: "1",
        metrica: "won",
        granularidade: "mensal",
        escopo: "global",
        valor: 100,
        ativo: true,
      });
    });

    it("usa fallback de escopo quando coluna vier null", async () => {
      mockPrisma.meta.findMany.mockResolvedValue([fakeRow({ escopo: null, usuarioId: BigInt(5) })]);
      const result = await service.list({});
      expect(result[0].escopo).toBe("individual");
    });

    it("aplica filtro por escopo direto na coluna generated", async () => {
      mockPrisma.meta.findMany.mockResolvedValue([]);
      await service.list({ escopo: "time" });
      const where = mockPrisma.meta.findMany.mock.calls[0][0].where;
      expect(where.escopo).toBe("time");
    });

    it("aplica filtro por usuarioId convertido para BigInt", async () => {
      mockPrisma.meta.findMany.mockResolvedValue([]);
      await service.list({ usuarioId: "42" });
      const where = mockPrisma.meta.findMany.mock.calls[0][0].where;
      expect(where.usuarioId).toBe(BigInt(42));
    });

    it("aplica filtro ativo=true/false", async () => {
      mockPrisma.meta.findMany.mockResolvedValue([]);
      await service.list({ ativo: "true" });
      expect(mockPrisma.meta.findMany.mock.calls[0][0].where.ativo).toBe(true);

      mockPrisma.meta.findMany.mockClear();
      await service.list({ ativo: "false" });
      expect(mockPrisma.meta.findMany.mock.calls[0][0].where.ativo).toBe(false);
    });
  });

  // ── create ──────────────────────────────────────────────────────────

  describe("create", () => {
    const baseInput = {
      granularidade: "mensal" as const,
      metrica: "won",
      periodoInicio: "2026-05-01",
      periodoFim: "2026-05-31",
      valor: 100,
    };

    it("cria meta global quando nenhum escopo preenchido", async () => {
      mockPrisma.meta.create.mockResolvedValue(fakeRow());
      const result = await service.create(baseInput);
      expect(result.escopo).toBe("global");
      expect(mockPrisma.meta.create).toHaveBeenCalled();
    });

    it("lança BadRequest quando 2+ escopos preenchidos", async () => {
      await expect(
        service.create({ ...baseInput, usuarioId: "1", timeId: "2" }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.meta.create).not.toHaveBeenCalled();
    });

    it("lança BadRequest quando periodoFim < periodoInicio", async () => {
      await expect(
        service.create({ ...baseInput, periodoInicio: "2026-05-31", periodoFim: "2026-05-01" }),
      ).rejects.toThrow(BadRequestException);
    });

    it("converte unique constraint (P2002) em ConflictException", async () => {
      const err = Object.assign(new Error("unique"), { code: "P2002" });
      mockPrisma.meta.create.mockRejectedValue(err);
      await expect(service.create(baseInput)).rejects.toThrow(ConflictException);
    });

    it("converte usuarioId/timeId/roleId string para BigInt", async () => {
      mockPrisma.meta.create.mockResolvedValue(fakeRow({ usuarioId: BigInt(5), escopo: "individual" }));
      await service.create({ ...baseInput, usuarioId: "5" });
      const data = mockPrisma.meta.create.mock.calls[0][0].data;
      expect(data.usuarioId).toBe(BigInt(5));
      expect(data.timeId).toBeNull();
      expect(data.roleId).toBeNull();
    });
  });

  // ── update ──────────────────────────────────────────────────────────

  describe("update", () => {
    it("lança NotFoundException quando id não existe", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue(null);
      await expect(service.update("99", { valor: 200 })).rejects.toThrow(NotFoundException);
    });

    it("lança BadRequest quando 2+ escopos no update combinado com existing", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue({
        usuarioId: BigInt(1),
        timeId: null,
        roleId: null,
      });

      await expect(service.update("1", { timeId: "2" })).rejects.toThrow(BadRequestException);
    });

    it("atualiza apenas campos fornecidos", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue({
        usuarioId: null,
        timeId: null,
        roleId: null,
      });
      mockPrisma.meta.update.mockResolvedValue(fakeRow({ valor: { toString: () => "500" } }));

      await service.update("1", { valor: 500 });
      const data = mockPrisma.meta.update.mock.calls[0][0].data;
      expect(data.valor).toBe(500);
      expect(data.metrica).toBeUndefined();
    });

    it("aceita null em usuarioId/timeId/roleId pra limpar escopo", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue({
        usuarioId: BigInt(1),
        timeId: null,
        roleId: null,
      });
      mockPrisma.meta.update.mockResolvedValue(fakeRow());

      await service.update("1", { usuarioId: null });
      const data = mockPrisma.meta.update.mock.calls[0][0].data;
      expect(data.usuarioId).toBeNull();
    });
  });

  // ── remove ──────────────────────────────────────────────────────────

  describe("remove", () => {
    it("lança NotFoundException quando id não existe", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue(null);
      await expect(service.remove("99")).rejects.toThrow(NotFoundException);
    });

    it("deleta quando existe", async () => {
      mockPrisma.meta.findUnique.mockResolvedValue({ id: BigInt(1) });
      mockPrisma.meta.delete.mockResolvedValue({});
      const result = await service.remove("1");
      expect(result).toEqual({ ok: true });
      expect(mockPrisma.meta.delete).toHaveBeenCalledWith({ where: { id: BigInt(1) } });
    });
  });
});
