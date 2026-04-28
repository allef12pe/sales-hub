import { BadRequestException } from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";

const mockLeadSummary = {
  id: "1",
  leadNumber: "42",
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: "11999999999",
  empresa: "Empresa Ltda",
  faturamento: "500k-1M",
  source: "google",
  campaign: "leads-2024",
  possui100k: true,
  sdrName: "Ana SDR",
  status: { id: "1", status: "Novo", ordem: 1, descricao: null },
  etapa: { id: "2", nome: "Qualificado", ordem: 2, descricao: null },
  tags: ["importador"],
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: "2024-01-16T10:00:00.000Z",
};

const mockListResponse = {
  data: [mockLeadSummary],
  page: 1,
  pageSize: 25,
  total: 1,
  totalPages: 1,
};

describe("LeadsController", () => {
  let controller: LeadsController;

  const mockLeadsService = {
    findMany: jest.fn().mockResolvedValue(mockListResponse),
    findByLeadNumber: jest.fn().mockResolvedValue({
      ...mockLeadSummary,
      sourceTag: "cpc",
      pagina: "landing-v2",
      duplicado: false,
      sdrId: "10",
      closerId: "20",
      assigneeId: null,
      creatorId: "10",
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [LeadsController],
      providers: [{ provide: LeadsService, useValue: mockLeadsService }],
    }).compile();

    controller = module.get<LeadsController>(LeadsController);
  });

  // ─── GET /leads ────────────────────────────────────────────────────────────

  describe("findMany", () => {
    it("delega ao LeadsService com query parseada", async () => {
      const result = await controller.findMany({ page: "1", pageSize: "10" });

      expect(mockLeadsService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 10 }),
      );
      expect(result).toEqual(mockListResponse);
    });

    it("usa defaults quando query está vazia", async () => {
      await controller.findMany({});

      expect(mockLeadsService.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 25 }),
      );
    });

    it("lança BadRequestException para query inválida", async () => {
      await expect(
        controller.findMany({ page: "abc" }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── GET /leads/:leadNumber ────────────────────────────────────────────────

  describe("findOne", () => {
    it("delega ao LeadsService com leadNumber correto", async () => {
      const result = await controller.findOne("42");

      expect(mockLeadsService.findByLeadNumber).toHaveBeenCalledWith("42");
      expect(result.leadNumber).toBe("42");
    });

    it("lança BadRequestException para leadNumber não numérico", async () => {
      await expect(controller.findOne("abc")).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
