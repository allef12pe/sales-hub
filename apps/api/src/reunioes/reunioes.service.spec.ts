import { NotFoundException } from "@nestjs/common";
import { ReunioesService } from "./reunioes.service";
import type { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────

const dbReuniaoBase = {
  id: BigInt(1),
  createdAt: new Date("2024-01-15T10:00:00.000Z"),
  updatedAt: new Date("2024-01-16T10:00:00.000Z"),
  leadId: BigInt(10),
  closerId: BigInt(20),
  sdrId: BigInt(30),
  creatorId: BigInt(5),
  agendaId: null,
  dataAgendada: new Date("2024-02-01T14:00:00.000Z"),
  dataFinalAgendada: new Date("2024-02-01T15:00:00.000Z"),
  dataRealizada: null,
  resultado: null,
  observacoes: "Observação de teste",
  nutshellId: null,
  leadNumber: BigInt(42),
  duracao: null,
  linkReuniao: "https://meet.google.com/abc",
  linkGravacao: null,
  linkTranscricao: null,
  statusId: BigInt(3),
  deletado: false,
  lead: { nome: "João Empresário", email: "joao@empresa.com", empresa: "Empresa Ltda" },
  sdr: { nome: "SDR Silva" },
  closer: { nome: "Closer Costa" },
};

// ─── Mocks ────────────────────────────────────────────────────────────────

const mockPrisma = {
  reuniao: {
    count: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

// ─── Setup ────────────────────────────────────────────────────────────────

describe("ReunioesService", () => {
  let service: ReunioesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReunioesService(mockPrisma as unknown as PrismaService);
  });

  // ─── findMany ───────────────────────────────────────────────────────────

  describe("findMany", () => {
    it("retorna lista paginada com total e totalPages corretos", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(50));
      mockPrisma.reuniao.findMany.mockResolvedValue([dbReuniaoBase]);

      const result = await service.findMany({ page: 1, pageSize: 24 });

      expect(result.total).toBe(50);
      expect(result.totalPages).toBe(3); // ceil(50/24)
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe("1");
    });

    it("mapeia corretamente campos do lead, sdr e closer", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(1));
      mockPrisma.reuniao.findMany.mockResolvedValue([dbReuniaoBase]);

      const { data } = await service.findMany({ page: 1, pageSize: 24 });

      expect(data[0].leadNome).toBe("João Empresário");
      expect(data[0].leadEmail).toBe("joao@empresa.com");
      expect(data[0].leadEmpresa).toBe("Empresa Ltda");
      expect(data[0].sdrNome).toBe("SDR Silva");
      expect(data[0].closerNome).toBe("Closer Costa");
    });

    it("serializa BigInt IDs como string", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(1));
      mockPrisma.reuniao.findMany.mockResolvedValue([dbReuniaoBase]);

      const { data } = await service.findMany({ page: 1, pageSize: 24 });

      expect(typeof data[0].id).toBe("string");
      expect(data[0].id).toBe("1");
      expect(data[0].leadNumber).toBe("42");
      expect(data[0].statusId).toBe("3");
    });

    it("aplica filtro de search via lead.nome, email, empresa", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(0));
      mockPrisma.reuniao.findMany.mockResolvedValue([]);

      await service.findMany({ page: 1, pageSize: 24, search: "João" });

      const whereArg = mockPrisma.reuniao.findMany.mock.calls[0][0].where;
      expect(whereArg.OR).toBeDefined();
      expect(whereArg.OR[0].lead.nome.contains).toBe("João");
    });

    it("aplica filtro de statusId como BigInt", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(0));
      mockPrisma.reuniao.findMany.mockResolvedValue([]);

      await service.findMany({ page: 1, pageSize: 24, statusId: "3" });

      const whereArg = mockPrisma.reuniao.findMany.mock.calls[0][0].where;
      expect(whereArg.statusId).toBe(BigInt(3));
    });

    it("calcula skip correto para paginação", async () => {
      mockPrisma.reuniao.count.mockResolvedValue(BigInt(100));
      mockPrisma.reuniao.findMany.mockResolvedValue([]);

      await service.findMany({ page: 3, pageSize: 24 });

      const callArgs = mockPrisma.reuniao.findMany.mock.calls[0][0];
      expect(callArgs.skip).toBe(48); // (3-1) * 24
      expect(callArgs.take).toBe(24);
    });
  });

  // ─── findById ────────────────────────────────────────────────────────────

  describe("findById", () => {
    it("retorna reunião completa pelo id", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue(dbReuniaoBase);

      const result = await service.findById("1");

      expect(result.id).toBe("1");
      expect(result.leadId).toBe("10");
      expect(result.closerId).toBe("20");
      expect(result.sdrId).toBe("30");
    });

    it("inclui campos exclusivos do detalhe", async () => {
      const reuniaoComLinks = {
        ...dbReuniaoBase,
        linkGravacao: "https://drive.google.com/file",
        linkTranscricao: "https://notion.so/transcript",
      };
      mockPrisma.reuniao.findFirst.mockResolvedValue(reuniaoComLinks);

      const result = await service.findById("1");

      expect(result.linkGravacao).toBe("https://drive.google.com/file");
      expect(result.linkTranscricao).toBe("https://notion.so/transcript");
    });

    it("lança NotFoundException quando reunião não existe", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue(null);

      await expect(service.findById("999")).rejects.toThrow(NotFoundException);
    });

    it("busca com deletado: false e filtra lead órfão", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue(dbReuniaoBase);

      await service.findById("1");

      const whereArg = mockPrisma.reuniao.findFirst.mock.calls[0][0].where;
      expect(whereArg.deletado).toBe(false);
      expect(whereArg.id).toBe(BigInt(1));
      expect(whereArg.lead).toBeDefined(); // garante que o filtro de FK existe
    });
  });

  // ─── updateById ──────────────────────────────────────────────────────────

  describe("updateById", () => {
    it("atualiza statusId, resultado e dataRealizada", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue({ id: BigInt(1) });
      const updatedReuniao = {
        ...dbReuniaoBase,
        statusId: BigInt(2),
        resultado: "Won",
        dataRealizada: new Date("2024-02-01T15:00:00.000Z"),
      };
      mockPrisma.reuniao.update.mockResolvedValue(updatedReuniao);

      const result = await service.updateById("1", {
        statusId: "2",
        resultado: "Won",
        dataRealizada: "2024-02-01T15:00:00.000Z",
      });

      expect(result.statusId).toBe("2");
      expect(result.resultado).toBe("Won");
      expect(result.dataRealizada).toBeDefined();
    });

    it("lança NotFoundException quando reunião não existe", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue(null);

      await expect(service.updateById("999", { statusId: "2" })).rejects.toThrow(NotFoundException);
    });

    it("converte statusId para BigInt no update", async () => {
      mockPrisma.reuniao.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrisma.reuniao.update.mockResolvedValue({ ...dbReuniaoBase, statusId: BigInt(2) });

      await service.updateById("1", { statusId: "2" });

      const dataArg = mockPrisma.reuniao.update.mock.calls[0][0].data;
      expect(dataArg.statusId).toBe(BigInt(2));
    });
  });
});
