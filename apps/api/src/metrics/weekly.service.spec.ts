import { WeeklyService } from "./weekly.service";
import type { PrismaService } from "../prisma/prisma.service";

// ─── Mock ─────────────────────────────────────────────────────────────────────

const mockPrisma = {
  $queryRaw: jest.fn(),
} as unknown as PrismaService;

// ─── Fixtures ─────────────────────────────────────────────────────────────────

// Week starting Mon 2024-01-15 (Mon) → Sun 2024-01-21
const QUERY = { startDate: "2024-01-15", endDate: "2024-01-21" };

const rrRows = [
  { date: "2024-01-15", ra: 3n, rr: 2n, noshow: 0n },
  { date: "2024-01-16", ra: 5n, rr: 3n, noshow: 1n },
];

const wonRows = [
  { date: "2024-01-15", won: 1n, valor: { toFixed: (d: number) => (10000).toFixed(d) } },
  { date: "2024-01-16", won: 2n, valor: { toFixed: (d: number) => (20000).toFixed(d) } },
];

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("WeeklyService", () => {
  let service: WeeklyService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new WeeklyService(mockPrisma);
  });

  // ─── preVendasWeekly ──────────────────────────────────────────────────

  describe("preVendasWeekly", () => {
    it("retorna 7 dias com zeros quando não há dados", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue([]);

      const result = await service.preVendasWeekly(QUERY);

      expect(result.days).toHaveLength(7);
      expect(result.days[0]!.ra).toBe(0);
      expect(result.totals).toEqual({ ra: 0, rr: 0, noshow: 0 });
    });

    it("agrega RA/RR/NoShow corretamente", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue(rrRows);

      const result = await service.preVendasWeekly(QUERY);

      const monday = result.days.find(d => d.date === "2024-01-15")!;
      expect(monday.ra).toBe(3);
      expect(monday.rr).toBe(2);
      expect(monday.noshow).toBe(0);
    });

    it("totaliza corretamente", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue(rrRows);

      const result = await service.preVendasWeekly(QUERY);

      expect(result.totals.ra).toBe(8);  // 3 + 5
      expect(result.totals.rr).toBe(5);  // 2 + 3
      expect(result.totals.noshow).toBe(1);
    });

    it("inclui nomes de dias corretos (Seg, Ter)", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue([]);

      const result = await service.preVendasWeekly(QUERY);

      // 2024-01-15 é segunda-feira
      expect(result.days[0]!.dayName).toBe("Seg");
      expect(result.days[1]!.dayName).toBe("Ter");
    });

    it("retorna week.start e week.end corretos", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue([]);

      const result = await service.preVendasWeekly(QUERY);

      expect(result.week.start).toBe("2024-01-15");
      expect(result.week.end).toBe("2024-01-21");
    });
  });

  // ─── closerWeekly ─────────────────────────────────────────────────────

  describe("closerWeekly", () => {
    it("retorna 7 dias com zeros quando não há dados", async () => {
      (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue([]);

      const result = await service.closerWeekly(QUERY);

      expect(result.days).toHaveLength(7);
      expect(result.days[0]!.rr).toBe(0);
      expect(result.totals).toEqual({ rr: 0, won: 0, valorTotal: "0.00" });
    });

    it("agrega RR e Won corretamente", async () => {
      (mockPrisma.$queryRaw as jest.Mock)
        .mockResolvedValueOnce([{ date: "2024-01-15", rr: 3n }])
        .mockResolvedValueOnce(wonRows);

      const result = await service.closerWeekly(QUERY);

      const monday = result.days.find(d => d.date === "2024-01-15")!;
      expect(monday.rr).toBe(3);
      expect(monday.won).toBe(1);
      expect(monday.valorTotal).toBe("10000.00");
    });

    it("totaliza valor corretamente", async () => {
      (mockPrisma.$queryRaw as jest.Mock)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(wonRows);

      const result = await service.closerWeekly(QUERY);

      expect(result.totals.won).toBe(3);
      expect(result.totals.valorTotal).toBe("30000.00");
    });
  });
});
