import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { TimesService } from "./times.service";
import type { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  time: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    aggregate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  timeMembro: {
    findMany: jest.fn(),
    aggregate: jest.fn(),
    create: jest.fn(),
    deleteMany: jest.fn(),
  },
  usuario: {
    findMany: jest.fn(),
  },
};

describe("TimesService", () => {
  let service: TimesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TimesService(mockPrisma as unknown as PrismaService);
  });

  // ── list ────────────────────────────────────────────────────────────────

  describe("list", () => {
    it("retorna times com membrosCount serializado", async () => {
      mockPrisma.time.findMany.mockResolvedValue([
        {
          id: BigInt(1),
          nome: "Time Alpha",
          nutshellId: BigInt(99),
          createdAt: new Date("2026-01-01"),
          updatedAt: null,
          _count: { membros: 3 },
        },
      ]);

      const result = await service.list();
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: "1",
        nome: "Time Alpha",
        nutshellId: "99",
        membrosCount: 3,
      });
    });

    it("retorna lista vazia quando não há times", async () => {
      mockPrisma.time.findMany.mockResolvedValue([]);
      expect(await service.list()).toEqual([]);
    });
  });

  // ── create ──────────────────────────────────────────────────────────────

  describe("create", () => {
    it("cria time e retorna serializado", async () => {
      mockPrisma.time.findFirst.mockResolvedValue(null);
      mockPrisma.time.aggregate.mockResolvedValue({ _max: { id: BigInt(5) } });
      mockPrisma.time.create.mockResolvedValue({
        id: BigInt(6),
        nome: "Novo Time",
        nutshellId: null,
        createdAt: new Date(),
        updatedAt: null,
        _count: { membros: 0 },
      });

      const result = await service.create({ nome: "Novo Time" });
      expect(result.id).toBe("6");
      expect(result.nome).toBe("Novo Time");
      expect(mockPrisma.time.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ id: BigInt(6), nome: "Novo Time", nutshellId: null }),
        }),
      );
    });

    it("usa BigInt(0)+1 quando tabela vazia (sem max id)", async () => {
      mockPrisma.time.findFirst.mockResolvedValue(null);
      mockPrisma.time.aggregate.mockResolvedValue({ _max: { id: null } });
      mockPrisma.time.create.mockResolvedValue({
        id: BigInt(1),
        nome: "Primeiro",
        nutshellId: null,
        createdAt: new Date(),
        updatedAt: null,
        _count: { membros: 0 },
      });

      await service.create({ nome: "Primeiro" });
      expect(mockPrisma.time.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ id: BigInt(1) }) }),
      );
    });

    it("lança ConflictException quando nome duplicado", async () => {
      mockPrisma.time.findFirst.mockResolvedValue({ id: BigInt(2), nome: "Time Alpha" });

      await expect(service.create({ nome: "Time Alpha" })).rejects.toThrow(ConflictException);
      expect(mockPrisma.time.create).not.toHaveBeenCalled();
    });

    it("converte nutshellId string para BigInt", async () => {
      mockPrisma.time.findFirst.mockResolvedValue(null);
      mockPrisma.time.aggregate.mockResolvedValue({ _max: { id: BigInt(0) } });
      mockPrisma.time.create.mockResolvedValue({
        id: BigInt(1),
        nome: "X",
        nutshellId: BigInt(123),
        createdAt: new Date(),
        updatedAt: null,
        _count: { membros: 0 },
      });

      await service.create({ nome: "X", nutshellId: "123" });
      const call = mockPrisma.time.create.mock.calls[0][0];
      expect(call.data.nutshellId).toBe(BigInt(123));
    });
  });

  // ── update ──────────────────────────────────────────────────────────────

  describe("update", () => {
    it("lança NotFoundException quando id não existe", async () => {
      mockPrisma.time.findUnique.mockResolvedValue(null);
      await expect(service.update("99", { nome: "X" })).rejects.toThrow(NotFoundException);
    });

    it("atualiza time existente", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({
        id: BigInt(1),
        nome: "Velho",
        nutshellId: null,
      });
      mockPrisma.time.findFirst.mockResolvedValue(null);
      mockPrisma.time.update.mockResolvedValue({
        id: BigInt(1),
        nome: "Novo",
        nutshellId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { membros: 2 },
      });

      const result = await service.update("1", { nome: "Novo" });
      expect(result.nome).toBe("Novo");
      expect(mockPrisma.time.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(1) },
          data: expect.objectContaining({ nome: "Novo" }),
        }),
      );
    });

    it("lança ConflictException quando renomeia para nome existente", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1), nome: "Antigo", nutshellId: null });
      mockPrisma.time.findFirst.mockResolvedValue({ id: BigInt(2), nome: "Outro" });

      await expect(service.update("1", { nome: "Outro" })).rejects.toThrow(ConflictException);
    });

    it("não checa duplicata quando nome não muda", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1), nome: "Mesmo", nutshellId: null });
      mockPrisma.time.update.mockResolvedValue({
        id: BigInt(1),
        nome: "Mesmo",
        nutshellId: BigInt(50),
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { membros: 0 },
      });

      await service.update("1", { nutshellId: "50" });
      expect(mockPrisma.time.findFirst).not.toHaveBeenCalled();
    });
  });

  // ── remove ──────────────────────────────────────────────────────────────

  describe("remove", () => {
    it("lança NotFoundException quando id não existe", async () => {
      mockPrisma.time.findUnique.mockResolvedValue(null);
      await expect(service.remove("99")).rejects.toThrow(NotFoundException);
    });

    it("deleta sem force quando não tem membros", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({
        id: BigInt(1),
        _count: { membros: 0 },
      });
      mockPrisma.time.delete.mockResolvedValue({});

      const result = await service.remove("1");
      expect(result.membrosRemovidos).toBe(0);
      expect(mockPrisma.timeMembro.deleteMany).not.toHaveBeenCalled();
      expect(mockPrisma.time.delete).toHaveBeenCalledWith({ where: { id: BigInt(1) } });
    });

    it("lança BadRequestException quando tem membros e force=false", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({
        id: BigInt(1),
        _count: { membros: 3 },
      });

      await expect(service.remove("1")).rejects.toThrow(BadRequestException);
      expect(mockPrisma.time.delete).not.toHaveBeenCalled();
    });

    it("limpa membros e deleta quando force=true", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({
        id: BigInt(1),
        _count: { membros: 5 },
      });
      mockPrisma.timeMembro.deleteMany.mockResolvedValue({ count: 5 });
      mockPrisma.time.delete.mockResolvedValue({});

      const result = await service.remove("1", { force: true });
      expect(result.membrosRemovidos).toBe(5);
      expect(mockPrisma.timeMembro.deleteMany).toHaveBeenCalledWith({ where: { timeId: BigInt(1) } });
      expect(mockPrisma.time.delete).toHaveBeenCalled();
    });
  });

  // ── assignUsuarios ──────────────────────────────────────────────────────

  describe("assignUsuarios", () => {
    it("retorna zeros quando array vazio", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1) });
      const result = await service.assignUsuarios("1", []);
      expect(result).toEqual({ ok: true, total: 0, inseridos: 0, jaExistiam: 0, naoEncontrados: 0 });
    });

    it("lança NotFoundException quando time não existe", async () => {
      mockPrisma.time.findUnique.mockResolvedValue(null);
      await expect(service.assignUsuarios("99", ["1"])).rejects.toThrow(NotFoundException);
    });

    it("insere apenas usuários válidos e novos", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1) });
      // 1 e 2 existem, 999 não existe
      mockPrisma.usuario.findMany.mockResolvedValue([{ id: BigInt(1) }, { id: BigInt(2) }]);
      // 1 já é membro, 2 não é
      mockPrisma.timeMembro.findMany.mockResolvedValue([{ usuarioId: BigInt(1) }]);
      mockPrisma.timeMembro.aggregate.mockResolvedValue({ _max: { id: BigInt(10) } });
      mockPrisma.timeMembro.create.mockResolvedValue({});

      const result = await service.assignUsuarios("1", ["1", "2", "999"]);
      expect(result).toEqual({
        ok: true,
        total: 3,
        inseridos: 1,
        jaExistiam: 1,
        naoEncontrados: 1,
      });
      // só usuário 2 foi criado
      expect(mockPrisma.timeMembro.create).toHaveBeenCalledTimes(1);
      const callData = mockPrisma.timeMembro.create.mock.calls[0][0].data;
      expect(callData.usuarioId).toBe(BigInt(2));
    });
  });

  // ── removeUsuariosFromTime ──────────────────────────────────────────────

  describe("removeUsuariosFromTime", () => {
    it("retorna zeros quando array vazio", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1) });
      const result = await service.removeUsuariosFromTime("1", []);
      expect(result).toEqual({ ok: true, total: 0, removidos: 0, naoEramMembros: 0 });
    });

    it("lança NotFoundException quando time não existe", async () => {
      mockPrisma.time.findUnique.mockResolvedValue(null);
      await expect(service.removeUsuariosFromTime("99", ["1"])).rejects.toThrow(NotFoundException);
    });

    it("conta corretamente removidos vs não-membros", async () => {
      mockPrisma.time.findUnique.mockResolvedValue({ id: BigInt(1) });
      mockPrisma.timeMembro.deleteMany.mockResolvedValue({ count: 2 });

      const result = await service.removeUsuariosFromTime("1", ["1", "2", "3"]);
      expect(result).toEqual({ ok: true, total: 3, removidos: 2, naoEramMembros: 1 });
    });
  });

  // ── listMembros ────────────────────────────────────────────────────────

  describe("listMembros", () => {
    it("retorna IDs dos membros como string", async () => {
      mockPrisma.timeMembro.findMany.mockResolvedValue([
        { usuarioId: BigInt(10) },
        { usuarioId: BigInt(20) },
        { usuarioId: null }, // ignorado
      ]);

      const result = await service.listMembros("1");
      expect(result.usuarioIds).toEqual(["10", "20"]);
    });
  });
});
