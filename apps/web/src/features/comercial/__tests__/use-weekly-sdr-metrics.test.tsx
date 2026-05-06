/**
 * Tests do hook sequencial useWeeklySdrMetrics.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import { useWeeklySdrMetrics } from "../hooks/use-weekly-sdr-metrics";

const API = "http://localhost:4000";
const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());
afterAll(() => localServer.close());

const fakeMetrics = (sdrId: string, overrides: Record<string, unknown> = {}) => ({
  sdrId,
  nome: `SDR ${sdrId}`,
  newLeads: 10,
  tentativas: 50,
  semResposta: 3,
  lixeira: 1,
  repescagem: 2,
  vaiAgendar: 4,
  ra: 8,
  rr: 6,
  noShow: 2,
  vaiFechar: 7,
  won: 5,
  ...overrides,
});

function wrapper() {
  const qc = createTestQueryClient();
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

describe("useWeeklySdrMetrics", () => {
  it("não dispara quando enabled=false", () => {
    let called = 0;
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, () => {
        called++;
        return HttpResponse.json([]);
      }),
    );

    renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["10"],
          enabled: false,
        }),
      { wrapper: wrapper() },
    );

    // Sem flush — chamada não deve disparar
    expect(called).toBe(0);
  });

  it("não dispara quando sdrIds vazio", () => {
    let called = 0;
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, () => {
        called++;
        return HttpResponse.json([]);
      }),
    );

    renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: [],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    expect(called).toBe(0);
  });

  it("registra todos os sdrIds no statusBySdrId após mount", async () => {
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, async ({ request }) => {
        const sdrId = new URL(request.url).searchParams.get("sdrIds")!;
        return HttpResponse.json([fakeMetrics(sdrId)]);
      }),
    );

    const { result } = renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["10", "20", "30"],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    // Status inicial pode ser pending ou loading dependendo do timing do effect
    await waitFor(() => {
      const validInitialStatuses = ["pending", "loading", "done"];
      expect(validInitialStatuses).toContain(result.current.statusBySdrId.get("10"));
    });
    // Os 3 SDRs devem estar registrados
    expect(result.current.statusBySdrId.size).toBe(3);
    expect(result.current.statusBySdrId.has("10")).toBe(true);
    expect(result.current.statusBySdrId.has("20")).toBe(true);
    expect(result.current.statusBySdrId.has("30")).toBe(true);
  });

  it("processa SDRs sequencialmente e popula metrics conforme conclui", async () => {
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, ({ request }) => {
        const sdrId = new URL(request.url).searchParams.get("sdrIds")!;
        return HttpResponse.json([fakeMetrics(sdrId)]);
      }),
    );

    const { result } = renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["10", "20"],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    await waitFor(() => {
      expect(result.current.statusBySdrId.get("10")).toBe("done");
      expect(result.current.statusBySdrId.get("20")).toBe("done");
    });

    expect(result.current.metricsBySdrId.get("10")?.newLeads).toBe(10);
    expect(result.current.metricsBySdrId.get("20")?.newLeads).toBe(10);
    expect(result.current.isFetching).toBe(false);
  });

  it("marca status='error' quando fetch falha", async () => {
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    const { result } = renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["99"],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    await waitFor(() => {
      expect(result.current.statusBySdrId.get("99")).toBe("error");
    });
    expect(result.current.errorBySdrId.get("99")).toBeDefined();
  });

  it("marca status='error' quando row tem campo error preenchido", async () => {
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, () =>
        HttpResponse.json([fakeMetrics("10", { error: "Nutshell timeout" })]),
      ),
    );

    const { result } = renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["10"],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    await waitFor(() => {
      expect(result.current.statusBySdrId.get("10")).toBe("error");
    });
    expect(result.current.errorBySdrId.get("10")).toBe("Nutshell timeout");
    // Metrics row ainda preenchida pra mostrar fields parciais
    expect(result.current.metricsBySdrId.get("10")).toBeDefined();
  });

  it("retrySingleSdr re-executa fetch e atualiza só aquele SDR", async () => {
    let callCount = 0;
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, ({ request }) => {
        callCount++;
        const sdrId = new URL(request.url).searchParams.get("sdrIds")!;
        // Primeira chamada erro, segunda OK
        if (callCount === 1) {
          return HttpResponse.json([fakeMetrics(sdrId, { error: "fail" })]);
        }
        return HttpResponse.json([fakeMetrics(sdrId, { newLeads: 999 })]);
      }),
    );

    const { result } = renderHook(
      () =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["77"],
          enabled: true,
        }),
      { wrapper: wrapper() },
    );

    await waitFor(() => {
      expect(result.current.statusBySdrId.get("77")).toBe("error");
    });

    await act(async () => {
      await result.current.retrySingleSdr("77");
    });

    expect(result.current.statusBySdrId.get("77")).toBe("done");
    expect(result.current.metricsBySdrId.get("77")?.newLeads).toBe(999);
    expect(result.current.errorBySdrId.has("77")).toBe(false);
  });

  it("bustToken força re-fetch mesmo com args idênticos", async () => {
    let callCount = 0;
    localServer.use(
      http.get(`${API}/api/metrics/prevendas/weekly-sdr`, ({ request }) => {
        callCount++;
        const sdrId = new URL(request.url).searchParams.get("sdrIds")!;
        return HttpResponse.json([fakeMetrics(sdrId)]);
      }),
    );

    const { result, rerender } = renderHook(
      ({ bustToken }: { bustToken: number }) =>
        useWeeklySdrMetrics({
          weekStart: "2026-04-27",
          weekEnd: "2026-05-03",
          sdrIds: ["10"],
          enabled: true,
          bustToken,
        }),
      { wrapper: wrapper(), initialProps: { bustToken: 0 } },
    );

    await waitFor(() => expect(result.current.statusBySdrId.get("10")).toBe("done"));
    const callsAfterFirst = callCount;
    expect(callsAfterFirst).toBeGreaterThan(0);

    // Bump bustToken → re-run, callCount sobe
    rerender({ bustToken: 1 });
    await waitFor(() => expect(callCount).toBeGreaterThan(callsAfterFirst));
  });
});
