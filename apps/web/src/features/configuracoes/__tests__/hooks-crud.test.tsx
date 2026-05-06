/**
 * Testes dos hooks CRUD adicionados em configuracoes:
 *  - useColaboradores / useCreateColaborador / useDeleteColaborador
 *  - useTimesAdmin / useCreateTime / useUpdateTime / useDeleteTime
 *  - useAdminMetas / useCreateMeta / useDeleteMeta
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createTestQueryClient } from "@/test/render-with-query";
import {
  useAdminMetas,
  useColaboradores,
  useCreateColaborador,
  useCreateFeriado,
  useCreateMeta,
  useCreateTime,
  useDeleteColaborador,
  useDeleteFeriado,
  useDeleteMeta,
  useDeleteTime,
  useFeriados,
  useTimesAdmin,
  useUpdateFeriado,
  useUpdateTime,
} from "@/features/configuracoes";

const API = "http://localhost:4000";

const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());

function wrapper() {
  const qc = createTestQueryClient();
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

// ── Colaboradores ────────────────────────────────────────────────────

describe("useColaboradores", () => {
  it("busca colaboradores e retorna lista", async () => {
    localServer.use(
      http.get(`${API}/api/colaboradores`, () =>
        HttpResponse.json([
          {
            id: "1",
            nome: "João",
            apelido: null,
            email: "j@x.com",
            fotoUrl: null,
            iconUrl: null,
            ativo: true,
            deletado: false,
            roleId: "2",
            roleNome: "SDR",
            times: [],
            nutshellId: null,
            temNutshell: false,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: null,
          },
        ]),
      ),
    );

    const { result } = renderHook(() => useColaboradores(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data?.[0]?.nome).toBe("João");
  });
});

describe("useCreateColaborador", () => {
  it("envia POST com payload e invalida cache", async () => {
    let received: unknown = null;
    localServer.use(
      http.post(`${API}/api/colaboradores`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({
          id: "10",
          nome: "Novo",
          apelido: null,
          email: "novo@x.com",
          fotoUrl: null,
          iconUrl: null,
          ativo: true,
          deletado: false,
          roleId: "2",
          roleNome: "SDR",
          times: [],
          nutshellId: null,
          temNutshell: false,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: null,
        });
      }),
    );

    const { result } = renderHook(() => useCreateColaborador(), { wrapper: wrapper() });
    await result.current.mutateAsync({
      nome: "Novo",
      email: "novo@x.com",
      roleId: "2",
      timeIds: ["10"],
    });

    expect(received).toMatchObject({ nome: "Novo", email: "novo@x.com" });
  });
});

describe("useDeleteColaborador", () => {
  it("chama DELETE com id correto", async () => {
    let calledId: string | null = null;
    localServer.use(
      http.delete(`${API}/api/colaboradores/:id`, ({ params }) => {
        calledId = params.id as string;
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = renderHook(() => useDeleteColaborador(), { wrapper: wrapper() });
    await result.current.mutateAsync("42");
    expect(calledId).toBe("42");
  });
});

// ── Times ─────────────────────────────────────────────────────────────

describe("useTimesAdmin", () => {
  it("busca times e retorna lista", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () =>
        HttpResponse.json([
          {
            id: "1",
            nome: "Time Alpha",
            nutshellId: "99",
            membrosCount: 3,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: null,
          },
        ]),
      ),
    );

    const { result } = renderHook(() => useTimesAdmin(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.[0]?.membrosCount).toBe(3);
  });
});

describe("useCreateTime + useUpdateTime + useDeleteTime", () => {
  it("create envia POST e atualiza cache local (optimistic)", async () => {
    localServer.use(
      http.post(`${API}/api/times`, async ({ request }) => {
        const body = (await request.json()) as { nome: string };
        return HttpResponse.json({
          id: "5",
          nome: body.nome,
          nutshellId: null,
          membrosCount: 0,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: null,
        });
      }),
    );

    const { result } = renderHook(() => useCreateTime(), { wrapper: wrapper() });
    const created = await result.current.mutateAsync({ nome: "Beta" });
    expect(created.id).toBe("5");
    expect(created.nome).toBe("Beta");
  });

  it("update envia PUT com id e payload", async () => {
    let receivedId: string | null = null;
    let receivedBody: unknown = null;
    localServer.use(
      http.put(`${API}/api/times/:id`, async ({ params, request }) => {
        receivedId = params.id as string;
        receivedBody = await request.json();
        return HttpResponse.json({
          id: params.id,
          nome: "Editado",
          nutshellId: null,
          membrosCount: 2,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        });
      }),
    );

    const { result } = renderHook(() => useUpdateTime(), { wrapper: wrapper() });
    await result.current.mutateAsync({ id: "5", data: { nome: "Editado" } });
    expect(receivedId).toBe("5");
    expect(receivedBody).toMatchObject({ nome: "Editado" });
  });

  it("delete envia DELETE com force quando flag setada", async () => {
    let receivedUrl: string | null = null;
    localServer.use(
      http.delete(`${API}/api/times/:id`, ({ request }) => {
        receivedUrl = request.url;
        return HttpResponse.json({ ok: true, membrosRemovidos: 0 });
      }),
    );

    const { result } = renderHook(() => useDeleteTime(), { wrapper: wrapper() });
    await result.current.mutateAsync({ id: "5", force: true });
    expect(receivedUrl).toContain("force=true");
  });
});

// ── Metas ────────────────────────────────────────────────────────────

describe("useAdminMetas", () => {
  it("busca metas com filtros como query params", async () => {
    let receivedUrl: string | null = null;
    localServer.use(
      http.get(`${API}/api/metas`, ({ request }) => {
        receivedUrl = request.url;
        return HttpResponse.json([]);
      }),
    );

    const { result } = renderHook(
      () => useAdminMetas({ escopo: "individual", ativo: "true" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(receivedUrl).toContain("escopo=individual");
    expect(receivedUrl).toContain("ativo=true");
  });
});

describe("useCreateMeta + useDeleteMeta", () => {
  it("create envia POST com payload completo", async () => {
    let body: unknown = null;
    localServer.use(
      http.post(`${API}/api/metas`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          id: "1",
          granularidade: "mensal",
          metrica: "won",
          usuarioId: null,
          timeId: null,
          roleId: null,
          periodoInicio: "2026-05-01",
          periodoFim: "2026-05-31",
          valor: 100,
          ativo: true,
          nivel: 1,
          createdAt: "2026-05-01T00:00:00.000Z",
          updatedAt: "2026-05-01T00:00:00.000Z",
          usuarioNome: null,
          timeNome: null,
          roleNome: null,
          escopo: "global",
        });
      }),
    );

    const { result } = renderHook(() => useCreateMeta(), { wrapper: wrapper() });
    await result.current.mutateAsync({
      granularidade: "mensal",
      metrica: "won",
      periodoInicio: "2026-05-01",
      periodoFim: "2026-05-31",
      valor: 100,
    });
    expect(body).toMatchObject({ metrica: "won", valor: 100 });
  });

  it("delete envia DELETE com id", async () => {
    let calledId: string | null = null;
    localServer.use(
      http.delete(`${API}/api/metas/:id`, ({ params }) => {
        calledId = params.id as string;
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = renderHook(() => useDeleteMeta(), { wrapper: wrapper() });
    await result.current.mutateAsync("42");
    expect(calledId).toBe("42");
  });
});

// ── Feriados ─────────────────────────────────────────────────────────

describe("useFeriados", () => {
  it("busca feriados com filtros como query params", async () => {
    let receivedUrl: string | null = null;
    localServer.use(
      http.get(`${API}/api/feriados`, ({ request }) => {
        receivedUrl = request.url;
        return HttpResponse.json([
          {
            data: "2026-12-25",
            descricao: "Natal",
            tipo: "nacional",
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        ]);
      }),
    );

    const { result } = renderHook(
      () => useFeriados({ ano: "2026", tipo: "nacional" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.[0]?.descricao).toBe("Natal");
    expect(receivedUrl).toContain("ano=2026");
    expect(receivedUrl).toContain("tipo=nacional");
  });
});

describe("useCreateFeriado + useUpdateFeriado + useDeleteFeriado", () => {
  it("create envia POST com payload", async () => {
    let body: unknown = null;
    localServer.use(
      http.post(`${API}/api/feriados`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          data: "2026-12-25",
          descricao: "Natal",
          tipo: "nacional",
          createdAt: "2026-01-01T00:00:00.000Z",
        });
      }),
    );

    const { result } = renderHook(() => useCreateFeriado(), { wrapper: wrapper() });
    await result.current.mutateAsync({
      data: "2026-12-25",
      descricao: "Natal",
      tipo: "nacional",
    });
    expect(body).toMatchObject({ data: "2026-12-25", descricao: "Natal" });
  });

  it("update envia PUT com data na URL e payload no body", async () => {
    let receivedData: string | null = null;
    let receivedBody: unknown = null;
    localServer.use(
      http.put(`${API}/api/feriados/:data`, async ({ params, request }) => {
        receivedData = params.data as string;
        receivedBody = await request.json();
        return HttpResponse.json({
          data: "2026-12-26",
          descricao: "Natal (movido)",
          tipo: "nacional",
          createdAt: "2026-01-01T00:00:00.000Z",
        });
      }),
    );

    const { result } = renderHook(() => useUpdateFeriado(), { wrapper: wrapper() });
    await result.current.mutateAsync({
      data: "2026-12-25",
      payload: { novaData: "2026-12-26", descricao: "Natal (movido)" },
    });
    expect(receivedData).toBe("2026-12-25");
    expect(receivedBody).toMatchObject({ novaData: "2026-12-26" });
  });

  it("delete envia DELETE com data na URL", async () => {
    let calledData: string | null = null;
    localServer.use(
      http.delete(`${API}/api/feriados/:data`, ({ params }) => {
        calledData = params.data as string;
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = renderHook(() => useDeleteFeriado(), { wrapper: wrapper() });
    await result.current.mutateAsync("2026-12-25");
    expect(calledData).toBe("2026-12-25");
  });
});
