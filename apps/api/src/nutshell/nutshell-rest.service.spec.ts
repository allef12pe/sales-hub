import { NutshellRestService } from "./nutshell-rest.service";

describe("NutshellRestService", () => {
  let service: NutshellRestService;
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    process.env["NUTSHELL_API_KEY"] = "test-key";
    process.env["NUTSHELL_USER_EMAIL"] = "test@example.com";
    global.fetch = fetchMock as unknown as typeof fetch;
    service = new NutshellRestService();
  });

  function mockOk(body: unknown) {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue(body),
      text: jest.fn().mockResolvedValue(JSON.stringify(body)),
    });
  }

  // ── URL/query building ─────────────────────────────────────────────

  describe("get URL building", () => {
    it("usa key[] form pra arrays e bare key pra escalares", async () => {
      mockOk({ meta: { count: 5 } });

      await service.countActivitiesByParticipant(
        42,
        [295, 347],
        "2026-04-27",
        "2026-05-03",
      );

      const url = fetchMock.mock.calls[0][0];
      // participant[][] (1-element) e activityType[] (multi) usam form `key[]=v`
      expect(url).toContain("filter%5Bparticipant%5D%5B%5D=42-users");
      expect(url).toContain("filter%5BactivityType%5D%5B%5D=295");
      expect(url).toContain("filter%5BactivityType%5D%5B%5D=347");
      // status escalar (sem brackets duplos)
      expect(url).toContain("filter%5Bstatus%5D=logged");
      expect(url).toContain("filter%5BdateMin%5D=2026-04-27");
      expect(url).toContain("filter%5BdateMax%5D=2026-05-03");
    });

    it("ignora valores undefined/null/'' nos params", async () => {
      mockOk({ meta: { count: 0 } });

      await service.countLeadsInMilestone(263, 50);
      const url = fetchMock.mock.calls[0][0];
      // sem dateRange, filter[createdTime] não deve aparecer
      expect(url).not.toContain("filter%5BcreatedTime%5D");
      expect(url).toContain("filter%5Bmilestone%5D=263-stages");
      expect(url).toContain("filter%5Bowner%5D=50-users");
    });

    it("inclui createdTime quando range fornecido", async () => {
      mockOk({ meta: { count: 0 } });

      await service.countLeadsInMilestone(263, 50, {
        weekStart: "2026-04-27",
        weekEnd: "2026-05-03",
      });
      const url = fetchMock.mock.calls[0][0];
      expect(url).toContain("filter%5BcreatedTime%5D");
      expect(url).toContain("2026-04-27T00%3A00%3A00");
      expect(url).toContain("2026-05-03T23%3A59%3A59");
    });
  });

  // ── countActivitiesByParticipant ───────────────────────────────────

  describe("countActivitiesByParticipant", () => {
    it("retorna 0 quando activityTypeIds vazio (sem chamar fetch)", async () => {
      const count = await service.countActivitiesByParticipant(1, [], "2026-04-27", "2026-05-03");
      expect(count).toBe(0);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("lê meta.count da resposta", async () => {
      mockOk({ meta: { count: 27 }, activities: [] });
      const count = await service.countActivitiesByParticipant(42, [295], "2026-04-27", "2026-05-03");
      expect(count).toBe(27);
    });

    it("retorna 0 quando meta.count ausente", async () => {
      mockOk({ activities: [] });
      const count = await service.countActivitiesByParticipant(42, [295], "2026-04-27", "2026-05-03");
      expect(count).toBe(0);
    });

    it("omite filter[status] quando skipStatusFilter=true", async () => {
      mockOk({ meta: { count: 8 } });
      await service.countActivitiesByParticipant(
        42,
        [155],
        "2026-04-27",
        "2026-05-03",
        { skipStatusFilter: true },
      );
      const url = fetchMock.mock.calls[0][0];
      expect(url).not.toContain("filter%5Bstatus%5D");
    });
  });

  // ── countLeadsInMilestone ──────────────────────────────────────────

  describe("countLeadsInMilestone", () => {
    it("envia filter[milestone] e filter[owner] no formato XX-stages/users", async () => {
      mockOk({ meta: { count: 12 } });
      const count = await service.countLeadsInMilestone(311, 99);
      expect(count).toBe(12);
      const url = fetchMock.mock.calls[0][0];
      expect(url).toContain("filter%5Bmilestone%5D=311-stages");
      expect(url).toContain("filter%5Bowner%5D=99-users");
      expect(url).toContain("page%5Blimit%5D=1");
    });
  });

  // ── countLeadsInMilestoneByTag ─────────────────────────────────────

  describe("countLeadsInMilestoneByTag", () => {
    it("filtra por milestone + tags (sem owner, sem createdTime)", async () => {
      mockOk({ meta: { count: 3 } });
      const count = await service.countLeadsInMilestoneByTag(311, 555);
      expect(count).toBe(3);
      const url = fetchMock.mock.calls[0][0];
      expect(url).toContain("filter%5Bmilestone%5D=311-stages");
      expect(url).toContain("filter%5Btags%5D=555-tags");
      expect(url).not.toContain("filter%5Bowner%5D");
      expect(url).not.toContain("filter%5BcreatedTime%5D");
    });
  });

  // ── Cache ──────────────────────────────────────────────────────────

  describe("cache", () => {
    it("repete chamada idêntica usa cache (1 fetch só)", async () => {
      mockOk({ meta: { count: 10 } });

      await service.countLeadsInMilestone(263, 50);
      await service.countLeadsInMilestone(263, 50);

      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("invalidateCache permite nova chamada", async () => {
      mockOk({ meta: { count: 10 } });
      mockOk({ meta: { count: 20 } });

      await service.countLeadsInMilestone(263, 50);
      service.invalidateCache();
      const second = await service.countLeadsInMilestone(263, 50);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(second).toBe(20);
    });
  });

  // ── Auth ───────────────────────────────────────────────────────────

  describe("auth", () => {
    it("envia Authorization Basic no header", async () => {
      mockOk({ meta: { count: 0 } });
      await service.countLeadsInMilestone(1, 1);
      const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
      expect(headers.Authorization).toMatch(/^Basic /);
    });
  });
});
