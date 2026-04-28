import { UsuariosService } from "./usuarios.service";
import type { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  usuario: { findMany: jest.fn() },
  time: { findMany: jest.fn() },
  role: { findMany: jest.fn() },
};

describe("UsuariosService", () => {
  let service: UsuariosService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsuariosService(mockPrisma as unknown as PrismaService);
  });

  describe("findAll", () => {
    it("retorna lista de usuários ativos", async () => {
      mockPrisma.usuario.findMany.mockResolvedValue([
        { id: BigInt(1), nome: "Ana SDR", email: "ana@test.com", fotoUrl: null, ativo: true, role: { nome: "SDR" } },
      ]);

      const result = await service.findAll({});
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe("1");
      expect(result.data[0].roleNome).toBe("SDR");
    });

    it("filtra por funcao quando fornecida", async () => {
      mockPrisma.usuario.findMany.mockResolvedValue([]);

      await service.findAll({ funcao: "SDR" });

      const whereArg = mockPrisma.usuario.findMany.mock.calls[0][0].where;
      expect(whereArg.role.nome.equals).toBe("SDR");
    });
  });

  describe("findTimes", () => {
    it("retorna times com membros", async () => {
      mockPrisma.time.findMany.mockResolvedValue([
        {
          id: BigInt(1),
          nome: "Time Alpha",
          membros: [
            { usuario: { id: BigInt(10), nome: "Ana" } },
            { usuario: { id: BigInt(11), nome: "Bob" } },
          ],
        },
      ]);

      const result = await service.findTimes();
      expect(result.data).toHaveLength(1);
      expect(result.data[0].nome).toBe("Time Alpha");
      expect(result.data[0].membros).toHaveLength(2);
      expect(result.data[0].membros[0].id).toBe("10");
    });
  });

  describe("findFuncoes", () => {
    it("retorna funções com total de usuários", async () => {
      mockPrisma.role.findMany.mockResolvedValue([
        { id: BigInt(1), nome: "SDR", _count: { usuarios: 4 } },
        { id: BigInt(2), nome: "Closer", _count: { usuarios: 2 } },
      ]);

      const result = await service.findFuncoes();
      expect(result.data).toHaveLength(2);
      expect(result.data[0].nome).toBe("SDR");
      expect(result.data[0].totalUsuarios).toBe(4);
      expect(result.data[1].nome).toBe("Closer");
      expect(result.data[1].totalUsuarios).toBe(2);
    });
  });
});
