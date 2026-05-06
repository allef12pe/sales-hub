import { NutshellRpcService } from "./nutshell-rpc.service";

describe("NutshellRpcService", () => {
  let service: NutshellRpcService;
  const fetchMock = jest.fn();

  beforeEach(() => {
    // mockReset (não clearAllMocks) pra limpar queue de mockResolvedValueOnce.
    fetchMock.mockReset();
    process.env["NUTSHELL_API_KEY"] = "test-key";
    process.env["NUTSHELL_USER_EMAIL"] = "test@example.com";
    global.fetch = fetchMock as unknown as typeof fetch;
    service = new NutshellRpcService();
  });

  function mockJsonResponse(body: unknown, status = 200) {
    fetchMock.mockResolvedValueOnce({
      ok: status >= 200 && status < 300,
      status,
      json: jest.fn().mockResolvedValue(body),
      text: jest.fn().mockResolvedValue(JSON.stringify(body)),
    });
  }

  // ── findPaginated ───────────────────────────────────────────────────

  describe("findPaginated normalization", () => {
    it("normaliza objeto { '0': {...} } pra array", async () => {
      // findTags chama findPaginated; primeira página retorna objeto-keyed
      mockJsonResponse({ result: { "0": { id: 1, name: "tag1" }, "1": { id: 2, name: "tag2" } } });
      mockJsonResponse({ result: [] }); // segunda página vazia → break

      const result = await service.findTags();
      expect(result).toEqual([
        { id: 1, name: "tag1" },
        { id: 2, name: "tag2" },
      ]);
    });

    it("normaliza null pra array vazio", async () => {
      mockJsonResponse({ result: null });
      const result = await service.findTags();
      expect(result).toEqual([]);
    });

    it("aceita array normal", async () => {
      mockJsonResponse({ result: [{ id: 1, name: "tag1" }] });
      const result = await service.findTags();
      expect(result).toEqual([{ id: 1, name: "tag1" }]);
    });
  });

  // ── findUserByEmail ─────────────────────────────────────────────────

  describe("findUserByEmail", () => {
    it("retorna null quando lista vazia", async () => {
      mockJsonResponse({ result: [] });
      const result = await service.findUserByEmail("none@x.com");
      expect(result).toBeNull();
    });

    it("retorna match exato (case-insensitive)", async () => {
      mockJsonResponse({
        result: [
          { id: 1, name: "Outro", emails: ["outro@x.com"] },
          { id: 42, name: "Match", emails: ["TARGET@X.com"] },
        ],
      });

      const result = await service.findUserByEmail("target@x.com");
      expect(result?.id).toBe(42);
    });

    it("fallback pra primeiro hit quando não há match exato", async () => {
      mockJsonResponse({
        result: [{ id: 1, name: "Parcial", emails: ["partial-target@x.com"] }],
      });

      const result = await service.findUserByEmail("target@x.com");
      expect(result?.id).toBe(1);
    });
  });

  // ── newUser ─────────────────────────────────────────────────────────

  describe("newUser", () => {
    it("envia user com emails array, name, isEnabled", async () => {
      mockJsonResponse({ result: { id: 100, name: "Novo" } });

      const result = await service.newUser({
        email: "novo@x.com",
        name: "Novo",
        isEnabled: true,
      });

      expect(result).toEqual({ id: 100, name: "Novo" });
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.method).toBe("newUser");
      expect(body.params.user).toEqual({
        emails: ["novo@x.com"],
        name: "Novo",
        isEnabled: true,
      });
    });

    it("default isEnabled=true quando omitido", async () => {
      mockJsonResponse({ result: { id: 1 } });
      await service.newUser({ email: "x@x.com", name: "X" });
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.params.user.isEnabled).toBe(true);
    });
  });

  // ── deleteUser ──────────────────────────────────────────────────────

  describe("deleteUser", () => {
    it("retorna mode=deleted no caso normal", async () => {
      mockJsonResponse({ result: {} });
      const result = await service.deleteUser(50);
      expect(result).toEqual({ ok: true, mode: "deleted" });
    });

    it("fallback pra disable quando deleteUser não suportado", async () => {
      // Simula erro RPC permission/method com retry
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ error: { message: "method not allowed" } }),
        text: jest.fn(),
      });
      // 2 retries
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ error: { message: "method not allowed" } }),
        text: jest.fn(),
      });
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ error: { message: "method not allowed" } }),
        text: jest.fn(),
      });

      // Depois fallback editUser: getUser (rev) + editUser
      mockJsonResponse({ result: { id: 50, rev: "1-abc" } }); // getUser
      mockJsonResponse({ result: { id: 50 } }); // editUser

      const result = await service.deleteUser(50);
      expect(result).toEqual({ ok: true, mode: "disabled" });
    });
  });

  // ── countActivitiesByUser ──────────────────────────────────────────

  describe("countActivitiesByUser", () => {
    it("retorna 0 quando activityTypeIds vazio", async () => {
      const result = await service.countActivitiesByUser(1, [], "2026-01-01", "2026-01-31");
      expect(result).toBe(0);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("envia query com userId, activityTypeId array, startTime/endTime", async () => {
      mockJsonResponse({ result: [{ id: "1-activities" }, { id: "2-activities" }] });
      mockJsonResponse({ result: [] }); // próxima página

      const count = await service.countActivitiesByUser(42, [295, 347], "2026-04-27", "2026-05-03");
      expect(count).toBe(2);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.method).toBe("findActivities");
      expect(body.params.query).toEqual({
        userId: [42],
        activityTypeId: [295, 347],
        startTime: ">= 2026-04-27",
        endTime: "<= 2026-05-03",
      });
      expect(body.params.stubResponses).toBe(true);
    });
  });
});
