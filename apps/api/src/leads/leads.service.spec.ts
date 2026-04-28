import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { LeadsService } from "./leads.service";
import { PrismaService } from "../prisma/prisma.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const dbLead = {
  id: BigInt(1),
  createdAt: new Date("2024-01-15T10:00:00Z"),
  updatedAt: new Date("2024-01-16T10:00:00Z"),
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: "11999999999",
  empresa: "Empresa Ltda",
  faturamento: "500k-1M",
  source: "google",
  sourceTag: "cpc",
  campaign: "leads-2024",
  leadNumber: BigInt(42),
  possui100k: true,
  pagina: "landing-v2",
  nutshellLeadId: null,
  deletado: false,
  duplicado: false,
  sdrName: "Ana SDR",
  sdrId: BigInt(10),
  closerId: BigInt(20),
  assigneeId: null,
  creatorId: BigInt(10),
  statusId: BigInt(1),
  etapaId: BigInt(2),
  status: { id: BigInt(1), status: "Novo", ordem: 1, descricao: null },
  etapa: { id: BigInt(2), nome: "Qualificado", ordem: 2, descricao: null },
  tags: [{ id: BigInt(1), tag: "importador" }],
};

describe("LeadsService", () => {
  let service: LeadsService;

  const mockPrisma = {
    lead: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        LeadsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<LeadsService>(LeadsService);
  });

  // ─── findMany ─────────────────────────────────────────────────────────────

  describe("findMany", () => {
    it("retorna lista paginada com totais corretos", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(1));
      mockPrisma.lead.findMany.mockResolvedValue([dbLead]);

      const result = await service.findMany({
        page: 1,
        pageSize: 25,
      });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
      expect(result.page).toBe(1);
    });

    it("serializa BigInt como string", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(1));
      mockPrisma.lead.findMany.mockResolvedValue([dbLead]);

      const result = await service.findMany({ page: 1, pageSize: 25 });
      const lead = result.data[0];

      expect(typeof lead.id).toBe("string");
      expect(typeof lead.leadNumber).toBe("string");
      expect(lead.leadNumber).toBe("42");
      expect(lead.status?.id).toBe("1");
      expect(lead.etapa?.id).toBe("2");
    });

    it("inclui tags como array de strings", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(1));
      mockPrisma.lead.findMany.mockResolvedValue([dbLead]);

      const result = await service.findMany({ page: 1, pageSize: 25 });

      expect(result.data[0].tags).toEqual(["importador"]);
    });

    it("passa filtro de search no where do Prisma", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(0));
      mockPrisma.lead.findMany.mockResolvedValue([]);

      await service.findMany({ page: 1, pageSize: 25, search: "João" });

      const whereArg = mockPrisma.lead.findMany.mock.calls[0][0].where;
      expect(whereArg).toHaveProperty("OR");
    });

    it("passa filtro de statusId no where do Prisma", async () => {
      mockPrisma.lead.count.mockResolvedValue(BigInt(0));
      mockPrisma.lead.findMany.mockResolvedValue([]);

      await service.findMany({ page: 1, pageSize: 25, statusId: "1" });

      const whereArg = mockPrisma.lead.findMany.mock.calls[0][0].where;
      expect(whereArg.statusId).toBe(BigInt(1));
    });
  });

  // ─── findByLeadNumber ─────────────────────────────────────────────────────

  describe("findByLeadNumber", () => {
    it("retorna LeadDetail com campos extras", async () => {
      mockPrisma.lead.findFirst.mockResolvedValue(dbLead);

      const result = await service.findByLeadNumber("42");

      expect(result.leadNumber).toBe("42");
      expect(result.sourceTag).toBe("cpc");
      expect(result.pagina).toBe("landing-v2");
      expect(result.sdrId).toBe("10");
      expect(result.closerId).toBe("20");
    });

    it("lança NotFoundException quando lead não existe", async () => {
      mockPrisma.lead.findFirst.mockResolvedValue(null);

      await expect(service.findByLeadNumber("999")).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
