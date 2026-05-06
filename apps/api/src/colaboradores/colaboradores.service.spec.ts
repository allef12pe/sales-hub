import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ColaboradoresService } from "./colaboradores.service";
import type { PrismaService } from "../prisma/prisma.service";
import type { NutshellRpcService } from "../nutshell/nutshell-rpc.service";

const mockPrisma = {
  usuario: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    aggregate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  timeMembro: {
    findMany: jest.fn(),
    aggregate: jest.fn(),
    create: jest.fn(),
    deleteMany: jest.fn(),
  },
  usuarioImagem: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
  },
};

const mockNutshell = {
  findUserByEmail: jest.fn(),
  newUser: jest.fn(),
  editUser: jest.fn(),
  deleteUser: jest.fn(),
};

function fakeUsuario(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    nome: "João",
    apelido: null,
    email: "joao@empresa.com",
    fotoUrl: null,
    ativo: true,
    deletado: false,
    roleId: BigInt(2),
    nutshellId: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: null,
    role: { id: BigInt(2), nome: "SDR" },
    ...overrides,
  };
}

describe("ColaboradoresService", () => {
  let service: ColaboradoresService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ColaboradoresService(
      mockPrisma as unknown as PrismaService,
      mockNutshell as unknown as NutshellRpcService,
    );
  });

  // ── list ─────────────────────────────────────────────────────────────

  describe("list", () => {
    it("filtra apenas com role_id NOT NULL e deletado=false", async () => {
      mockPrisma.usuario.findMany.mockResolvedValue([fakeUsuario()]);
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findMany.mockResolvedValue([]);

      await service.list();
      const where = mockPrisma.usuario.findMany.mock.calls[0][0].where;
      expect(where.deletado).toBe(false);
      expect(where.roleId).toEqual({ not: null });
    });

    it("agrupa times e icons por usuario_id (batch)", async () => {
      mockPrisma.usuario.findMany.mockResolvedValue([
        fakeUsuario({ id: BigInt(1) }),
        fakeUsuario({ id: BigInt(2), email: "b@b.com" }),
      ]);
      mockPrisma.timeMembro.findMany.mockResolvedValue([
        { usuarioId: BigInt(1), timeId: BigInt(10), time: { id: BigInt(10), nome: "Alpha" } },
      ]);
      mockPrisma.usuarioImagem.findMany.mockResolvedValue([
        { usuarioId: BigInt(2), bucket: "user_image", path: "2/icon.png" },
      ]);

      // Sem SUPABASE_URL → iconUrl null
      delete process.env.SUPABASE_URL;
      const result = await service.list();
      expect(result[0].times).toHaveLength(1);
      expect(result[0].times[0].nome).toBe("Alpha");
      expect(result[1].times).toEqual([]);
      expect(result[1].iconUrl).toBeNull();
    });

    it("constrói iconUrl quando SUPABASE_URL definida", async () => {
      process.env.SUPABASE_URL = "https://test.supabase.co";
      mockPrisma.usuario.findMany.mockResolvedValue([fakeUsuario()]);
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findMany.mockResolvedValue([
        { usuarioId: BigInt(1), bucket: "user_image", path: "1/avatar.png" },
      ]);

      const result = await service.list();
      expect(result[0].iconUrl).toBe(
        "https://test.supabase.co/storage/v1/object/public/user_image/1/avatar.png",
      );
    });
  });

  // ── lookupNutshell ──────────────────────────────────────────────────

  describe("lookupNutshell", () => {
    it("retorna found=false quando email não existe", async () => {
      mockNutshell.findUserByEmail.mockResolvedValue(null);
      const result = await service.lookupNutshell("none@x.com");
      expect(result).toEqual({ found: false, nutshellId: null, nome: null, email: null });
    });

    it("retorna found=true com dados quando existe", async () => {
      mockNutshell.findUserByEmail.mockResolvedValue({
        id: 42,
        name: "Achado",
        emails: ["achado@x.com"],
      });
      const result = await service.lookupNutshell("achado@x.com");
      expect(result).toEqual({
        found: true,
        nutshellId: "42",
        nome: "Achado",
        email: "achado@x.com",
      });
    });

    it("traduz erro do Nutshell em ServiceUnavailableException", async () => {
      mockNutshell.findUserByEmail.mockRejectedValue(new Error("timeout"));
      await expect(service.lookupNutshell("x@x.com")).rejects.toThrow(ServiceUnavailableException);
    });
  });

  // ── create ─────────────────────────────────────────────────────────

  describe("create", () => {
    const baseInput = {
      nome: "Novo",
      email: "novo@x.com",
      roleId: "2",
      timeIds: ["10"],
    };

    it("cria local sem Nutshell quando criarNoNutshell=false", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(null);
      mockPrisma.usuario.aggregate.mockResolvedValue({ _max: { id: BigInt(5) } });
      mockPrisma.usuario.create.mockResolvedValue(fakeUsuario({ id: BigInt(6) }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);
      mockPrisma.timeMembro.aggregate.mockResolvedValue({ _max: { id: BigInt(0) } });
      mockPrisma.timeMembro.create.mockResolvedValue({});
      mockPrisma.timeMembro.deleteMany.mockResolvedValue({ count: 0 });

      const result = await service.create({ ...baseInput });
      expect(result.id).toBe("6");
      expect(mockNutshell.findUserByEmail).not.toHaveBeenCalled();
      expect(mockNutshell.newUser).not.toHaveBeenCalled();
    });

    it("rejeita com 409 quando email já existe local", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(fakeUsuario());
      await expect(service.create(baseInput)).rejects.toThrow(ConflictException);
      expect(mockPrisma.usuario.create).not.toHaveBeenCalled();
    });

    it("rejeita com 409 quando email existe no Nutshell (criarNoNutshell=true)", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(null);
      mockNutshell.findUserByEmail.mockResolvedValue({ id: 99, emails: ["novo@x.com"] });

      await expect(
        service.create({ ...baseInput, criarNoNutshell: true }),
      ).rejects.toThrow(ConflictException);
      expect(mockNutshell.newUser).not.toHaveBeenCalled();
    });

    it("cria no Nutshell + DB quando criarNoNutshell=true e não existe", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(null);
      mockNutshell.findUserByEmail.mockResolvedValue(null);
      mockNutshell.newUser.mockResolvedValue({ id: 100, name: "Novo" });
      mockPrisma.usuario.aggregate.mockResolvedValue({ _max: { id: BigInt(5) } });
      mockPrisma.usuario.create.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(100) }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);
      mockPrisma.timeMembro.aggregate.mockResolvedValue({ _max: { id: BigInt(0) } });
      mockPrisma.timeMembro.create.mockResolvedValue({});
      mockPrisma.timeMembro.deleteMany.mockResolvedValue({ count: 0 });

      await service.create({ ...baseInput, criarNoNutshell: true });

      expect(mockNutshell.newUser).toHaveBeenCalledWith({
        email: "novo@x.com",
        name: "Novo",
        isEnabled: true,
      });
      const createData = mockPrisma.usuario.create.mock.calls[0][0].data;
      expect(createData.nutshellId).toBe(BigInt(100));
    });

    it("traduz falha do Nutshell em ServiceUnavailableException", async () => {
      mockPrisma.usuario.findFirst.mockResolvedValue(null);
      mockNutshell.findUserByEmail.mockRejectedValue(new Error("timeout"));

      await expect(
        service.create({ ...baseInput, criarNoNutshell: true }),
      ).rejects.toThrow(ServiceUnavailableException);
    });
  });

  // ── importFromNutshell ──────────────────────────────────────────────

  describe("importFromNutshell", () => {
    it("rejeita com 404 quando email não existe no Nutshell", async () => {
      mockNutshell.findUserByEmail.mockResolvedValue(null);
      await expect(
        service.importFromNutshell({
          email: "x@x.com",
          roleId: "2",
          timeIds: ["10"],
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it("rejeita com 409 quando já existe local", async () => {
      mockNutshell.findUserByEmail.mockResolvedValue({ id: 50, name: "X", emails: ["x@x.com"] });
      mockPrisma.usuario.findFirst.mockResolvedValue(fakeUsuario());

      await expect(
        service.importFromNutshell({
          email: "x@x.com",
          roleId: "2",
          timeIds: ["10"],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it("importa com nutshellId preenchido", async () => {
      mockNutshell.findUserByEmail.mockResolvedValue({ id: 77, name: "Maria", emails: ["m@x.com"] });
      mockPrisma.usuario.findFirst.mockResolvedValue(null);
      mockPrisma.usuario.aggregate.mockResolvedValue({ _max: { id: BigInt(0) } });
      mockPrisma.usuario.create.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(77) }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);
      mockPrisma.timeMembro.aggregate.mockResolvedValue({ _max: { id: BigInt(0) } });
      mockPrisma.timeMembro.create.mockResolvedValue({});
      mockPrisma.timeMembro.deleteMany.mockResolvedValue({ count: 0 });

      await service.importFromNutshell({
        email: "m@x.com",
        roleId: "2",
        timeIds: ["10"],
      });

      const createData = mockPrisma.usuario.create.mock.calls[0][0].data;
      expect(createData.nutshellId).toBe(BigInt(77));
      expect(createData.nome).toBe("Maria");
    });
  });

  // ── update ─────────────────────────────────────────────────────────

  describe("update", () => {
    it("rejeita com 404 quando id não existe", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(null);
      await expect(service.update("99", { nome: "X" })).rejects.toThrow(NotFoundException);
    });

    it("não chama Nutshell mesmo quando user tem nutshellId (sync desabilitado)", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(
        fakeUsuario({ nutshellId: BigInt(50) }),
      );
      mockPrisma.usuario.update.mockResolvedValue(fakeUsuario({ nome: "Editado" }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);

      await service.update("1", { nome: "Editado" });
      expect(mockNutshell.editUser).not.toHaveBeenCalled();
    });
  });

  // ── remove ─────────────────────────────────────────────────────────

  describe("remove", () => {
    it("rejeita com 404 quando id não existe ou já deletado", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(null);
      await expect(service.remove("99")).rejects.toThrow(NotFoundException);
    });

    it("soft-delete sem chamar Nutshell quando não tem nutshellId", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario());
      mockPrisma.usuario.update.mockResolvedValue({});

      const result = await service.remove("1");
      expect(result.ok).toBe(true);
      expect(result.nutshellMode).toBeUndefined();
      expect(mockNutshell.deleteUser).not.toHaveBeenCalled();
      const updateData = mockPrisma.usuario.update.mock.calls[0][0].data;
      expect(updateData.deletado).toBe(true);
      expect(updateData.ativo).toBe(false);
    });

    it("chama Nutshell delete quando tem nutshellId e propaga modo", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(80) }));
      mockNutshell.deleteUser.mockResolvedValue({ ok: true, mode: "disabled" });
      mockPrisma.usuario.update.mockResolvedValue({});

      const result = await service.remove("1");
      expect(mockNutshell.deleteUser).toHaveBeenCalledWith(80);
      expect(result.nutshellMode).toBe("disabled");
    });

    it("aborta quando Nutshell delete falha", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(80) }));
      mockNutshell.deleteUser.mockRejectedValue(new Error("timeout"));

      await expect(service.remove("1")).rejects.toThrow(ServiceUnavailableException);
      expect(mockPrisma.usuario.update).not.toHaveBeenCalled();
    });
  });

  // ── exportToNutshell ────────────────────────────────────────────────

  describe("exportToNutshell", () => {
    it("rejeita com 404 quando id não existe", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(null);
      await expect(service.exportToNutshell("99")).rejects.toThrow(NotFoundException);
    });

    it("rejeita com 409 quando já tem nutshellId", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(50) }));
      await expect(service.exportToNutshell("1")).rejects.toThrow(ConflictException);
    });

    it("usa ID existente do Nutshell quando email já existe lá", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario());
      mockNutshell.findUserByEmail.mockResolvedValue({ id: 200, emails: ["joao@empresa.com"] });
      mockPrisma.usuario.update.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(200) }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);

      await service.exportToNutshell("1");
      expect(mockNutshell.newUser).not.toHaveBeenCalled();
      const data = mockPrisma.usuario.update.mock.calls[0][0].data;
      expect(data.nutshellId).toBe(BigInt(200));
    });

    it("cria no Nutshell quando email não existe lá", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(fakeUsuario());
      mockNutshell.findUserByEmail.mockResolvedValue(null);
      mockNutshell.newUser.mockResolvedValue({ id: 300 });
      mockPrisma.usuario.update.mockResolvedValue(fakeUsuario({ nutshellId: BigInt(300) }));
      mockPrisma.timeMembro.findMany.mockResolvedValue([]);
      mockPrisma.usuarioImagem.findFirst.mockResolvedValue(null);

      await service.exportToNutshell("1");
      expect(mockNutshell.newUser).toHaveBeenCalled();
    });
  });
});
