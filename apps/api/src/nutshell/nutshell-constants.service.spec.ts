import { NutshellConstantsService } from "./nutshell-constants.service";
import type { NutshellRpcService } from "./nutshell-rpc.service";

const mockRpc = {
  findMilestones: jest.fn(),
  findActivityTypes: jest.fn(),
  findTags: jest.fn(),
};

describe("NutshellConstantsService", () => {
  let service: NutshellConstantsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NutshellConstantsService(mockRpc as unknown as NutshellRpcService);
  });

  // ── Milestones ─────────────────────────────────────────────────────

  describe("getWeeklyMilestoneIds", () => {
    it("resolve 5 milestones por substring case-insensitive com emoji", async () => {
      mockRpc.findMilestones.mockResolvedValue([
        { id: 263, name: "🟡 Sem Resposta 📵" },
        { id: 315, name: "🟡 Lixeira 🗑" },
        { id: 271, name: "🟡 Repescagem ♻️" },
        { id: 879, name: "🟡 Vai agendar! ♨️" },
        { id: 311, name: "⚫️🟢 Vai fechar 🔥" },
        { id: 1055, name: "LIXEIRA" }, // não bate com "🟡 lixeira"
        { id: 1075, name: "Vai agendar" }, // não bate com "🟡 vai agendar"
      ]);

      const ids = await service.getWeeklyMilestoneIds();
      expect(ids).toEqual({
        semResposta: 263,
        lixeira: 315,
        repescagem: 271,
        vaiAgendar: 879,
        vaiFechar: 311,
      });
    });

    it("retorna null quando milestone não encontrado", async () => {
      mockRpc.findMilestones.mockResolvedValue([]);
      const ids = await service.getWeeklyMilestoneIds();
      expect(ids).toEqual({
        semResposta: null,
        lixeira: null,
        repescagem: null,
        vaiAgendar: null,
        vaiFechar: null,
      });
    });

    it("usa cache em chamadas subsequentes (1 RPC call)", async () => {
      mockRpc.findMilestones.mockResolvedValue([]);
      await service.getWeeklyMilestoneIds();
      await service.getWeeklyMilestoneIds();
      expect(mockRpc.findMilestones).toHaveBeenCalledTimes(1);
    });
  });

  // ── ActivityTypes ──────────────────────────────────────────────────

  describe("getWeeklyActivityTypeIds", () => {
    it("resolve newLead, RA, RR, noShow + tentativas (📞-prefix, não aposentado)", async () => {
      mockRpc.findActivityTypes.mockResolvedValue([
        { id: 87, name: "[SDR] 🟡 NEW LEAD!" },
        { id: 295, name: "[SDR] 🟡 Reunião Agendada" },
        { id: 347, name: "[CLOSER] ⚫️ RR = Reunião Realizada ⭐" },
        { id: 155, name: "[SDR] 🟡 No-show" },
        { id: 351, name: "📞 Caixa postal" },
        { id: 355, name: "📞 Pediu p/ ligar depois" },
        { id: 359, name: "📞 Ligação completa" },
        { id: 999, name: "📞 Tentativa antiga (aposentado)" }, // excluído
      ]);

      const ids = await service.getWeeklyActivityTypeIds();
      expect(ids.newLead).toBe(87);
      expect(ids.reuniaoAgendada).toBe(295);
      expect(ids.reuniaoRealizada).toBe(347);
      expect(ids.noShow).toBe(155);
      expect(ids.tentativas.sort()).toEqual([351, 355, 359]);
    });

    it("retorna tentativas vazio quando nenhum 📞-type", async () => {
      mockRpc.findActivityTypes.mockResolvedValue([
        { id: 87, name: "NEW LEAD" },
      ]);
      const ids = await service.getWeeklyActivityTypeIds();
      expect(ids.tentativas).toEqual([]);
    });
  });

  // ── Tags ───────────────────────────────────────────────────────────

  describe("getTagIdByName", () => {
    it("retorna ID de tag exata case-insensitive", async () => {
      mockRpc.findTags.mockResolvedValue([
        { id: 100, name: "Paulo Cosmai" },
        { id: 200, name: "Outro" },
      ]);

      const id = await service.getTagIdByName("paulo cosmai");
      expect(id).toBe(100);
    });

    it("substring match quando exato não bate", async () => {
      mockRpc.findTags.mockResolvedValue([
        { id: 50, name: "Paulo Cosmai (SDR)" },
      ]);

      const id = await service.getTagIdByName("paulo cosmai");
      expect(id).toBe(50);
    });

    it("retorna null quando tag não existe", async () => {
      mockRpc.findTags.mockResolvedValue([]);
      const id = await service.getTagIdByName("inexistente");
      expect(id).toBeNull();
    });

    it("cache silencioso em 5min quando findTags falha", async () => {
      mockRpc.findTags.mockRejectedValue(new Error("RPC down"));
      const id = await service.getTagIdByName("qualquer");
      expect(id).toBeNull();
      // Segunda chamada não retenta (usa empty cache)
      await service.getTagIdByName("outro");
      expect(mockRpc.findTags).toHaveBeenCalledTimes(1);
    });
  });

  // ── invalidate ────────────────────────────────────────────────────

  describe("invalidate", () => {
    it("limpa todos os caches", async () => {
      mockRpc.findMilestones.mockResolvedValue([]);
      mockRpc.findActivityTypes.mockResolvedValue([]);
      mockRpc.findTags.mockResolvedValue([]);

      await service.getWeeklyMilestoneIds();
      await service.getWeeklyActivityTypeIds();
      await service.getTagsMap();

      service.invalidate();

      await service.getWeeklyMilestoneIds();
      await service.getWeeklyActivityTypeIds();
      await service.getTagsMap();

      expect(mockRpc.findMilestones).toHaveBeenCalledTimes(2);
      expect(mockRpc.findActivityTypes).toHaveBeenCalledTimes(2);
      expect(mockRpc.findTags).toHaveBeenCalledTimes(2);
    });
  });
});
