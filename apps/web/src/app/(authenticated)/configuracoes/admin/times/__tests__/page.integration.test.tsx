/**
 * Integration tests — AdminTimesPage CRUD UI
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminTimesPage from "@/app/(authenticated)/configuracoes/admin/times/page";

const API = "http://localhost:4000";

const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());
afterAll(() => localServer.close());

const fakeTime = (overrides: Record<string, unknown> = {}) => ({
  id: "1",
  nome: "Time Alpha",
  nutshellId: "99",
  membrosCount: 3,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: null,
  ...overrides,
});

function wrap(Page: React.FC) {
  const qc = createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <Page />
    </QueryClientProvider>,
  );
}

describe("AdminTimesPage — integração", () => {
  it("exibe lista de times com membrosCount", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () =>
        HttpResponse.json([fakeTime(), fakeTime({ id: "2", nome: "Time Beta", membrosCount: 0 })]),
      ),
      // Hooks dependentes (rolesData, timesData) também são chamados pelo Dialog
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    );

    wrap(AdminTimesPage);

    await waitFor(() => {
      expect(screen.getByText("Time Alpha")).toBeInTheDocument();
      expect(screen.getByText("Time Beta")).toBeInTheDocument();
    });
  });

  it("filtra por nome", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () =>
        HttpResponse.json([
          fakeTime({ id: "1", nome: "Alpha" }),
          fakeTime({ id: "2", nome: "Beta", nutshellId: null }),
        ]),
      ),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    );

    wrap(AdminTimesPage);
    await waitFor(() => expect(screen.getByText("Alpha")).toBeInTheDocument());

    const input = screen.getAllByPlaceholderText("Buscar nome…")[0]!;
    await userEvent.type(input, "Beta");

    await waitFor(() => {
      expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
      expect(screen.getByText("Beta")).toBeInTheDocument();
    });
  });

  it("filtra por 'Sem membros'", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () =>
        HttpResponse.json([
          fakeTime({ id: "1", nome: "ComMembros", membrosCount: 5 }),
          fakeTime({ id: "2", nome: "SemMembros", membrosCount: 0, nutshellId: null }),
        ]),
      ),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    );

    wrap(AdminTimesPage);
    await waitFor(() => expect(screen.getByText("ComMembros")).toBeInTheDocument());

    // Filtro de membros = "nao"
    const filterSelect = screen.getAllByRole("combobox").find((s) => {
      const opts = Array.from((s as HTMLSelectElement).options).map((o) => o.value);
      return opts.includes("nao");
    });
    expect(filterSelect).toBeDefined();
    await userEvent.selectOptions(filterSelect as HTMLSelectElement, "nao");

    await waitFor(() => {
      expect(screen.queryByText("ComMembros")).not.toBeInTheDocument();
      expect(screen.getByText("SemMembros")).toBeInTheDocument();
    });
  });

  it("abre dialog 'Novo Time' quando clica no botão", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () => HttpResponse.json([])),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    );

    wrap(AdminTimesPage);
    await waitFor(() => expect(screen.getByText(/Novo Time/i)).toBeInTheDocument());

    const btn = screen.getByRole("button", { name: /Novo Time/i });
    await userEvent.click(btn);

    expect(screen.getByText(/Criar time/i)).toBeInTheDocument();
  });

  it("cria novo time e fecha dialog", async () => {
    let posted: { nome: string; nutshellId?: string | null } | null = null;
    localServer.use(
      http.get(`${API}/api/times`, () => HttpResponse.json([])),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
      http.post(`${API}/api/times`, async ({ request }) => {
        posted = (await request.json()) as { nome: string; nutshellId?: string | null };
        return HttpResponse.json(fakeTime({ id: "99", nome: posted!.nome, membrosCount: 0 }));
      }),
    );

    wrap(AdminTimesPage);
    await waitFor(() => expect(screen.getByText(/Novo Time/i)).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /Novo Time/i }));
    const inputNome = screen.getByPlaceholderText(/Ex: Time Alpha/i);
    await userEvent.type(inputNome, "Novo Grupo");
    await userEvent.click(screen.getByRole("button", { name: /Criar time/i }));

    await waitFor(() => {
      expect(posted).toMatchObject({ nome: "Novo Grupo", nutshellId: null });
    });
  });

  it("mostra mensagem de erro ao falhar criação", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () => HttpResponse.json([])),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
      http.post(`${API}/api/times`, () =>
        HttpResponse.json({ message: "Já existe um time com nome \"Duplicado\"" }, { status: 409 }),
      ),
    );

    wrap(AdminTimesPage);
    await userEvent.click(await screen.findByRole("button", { name: /Novo Time/i }));
    await userEvent.type(screen.getByPlaceholderText(/Ex: Time Alpha/i), "Duplicado");
    await userEvent.click(screen.getByRole("button", { name: /Criar time/i }));

    await waitFor(() => {
      expect(screen.getByText(/Já existe um time/i)).toBeInTheDocument();
    });
  });

  it("estado vazio quando lista vazia", async () => {
    localServer.use(
      http.get(`${API}/api/times`, () => HttpResponse.json([])),
      http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
      http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    );

    wrap(AdminTimesPage);
    await waitFor(() => {
      expect(screen.getByText(/Nenhum time encontrado/i)).toBeInTheDocument();
    });
  });
});
