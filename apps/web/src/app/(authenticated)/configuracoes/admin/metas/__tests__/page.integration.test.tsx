/**
 * Integration tests — AdminMetasPage CRUD UI
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminMetasPage from "@/app/(authenticated)/configuracoes/admin/metas/page";

const API = "http://localhost:4000";
const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());
afterAll(() => localServer.close());

const fakeMeta = (overrides: Record<string, unknown> = {}) => ({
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
  ...overrides,
});

function defaultHandlers() {
  return [
    http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
    http.get(`${API}/api/usuarios/times`, () => HttpResponse.json({ data: [] })),
    http.get(`${API}/api/usuarios/funcoes`, () => HttpResponse.json({ data: [] })),
  ];
}

function wrap() {
  const qc = createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <AdminMetasPage />
    </QueryClientProvider>,
  );
}

describe("AdminMetasPage — integração", () => {
  it("exibe lista de metas com escopo global", async () => {
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, () => HttpResponse.json([fakeMeta()])),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText(/Toda empresa/i)).toBeInTheDocument();
      expect(screen.getByText("100")).toBeInTheDocument();
    });
  });

  it("exibe metas de escopo individual com nome do usuário", async () => {
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, () =>
        HttpResponse.json([
          fakeMeta({
            id: "2",
            escopo: "individual",
            usuarioId: "10",
            usuarioNome: "Agatha Fajardo",
          }),
        ]),
      ),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText("Agatha Fajardo")).toBeInTheDocument();
    });
  });

  it("filtra por escopo via dropdown", async () => {
    let calledUrl: string | null = null;
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, ({ request }) => {
        calledUrl = request.url;
        return HttpResponse.json([]);
      }),
    );

    wrap();
    await waitFor(() => expect(screen.getByText(/Nenhuma meta cadastrada/i)).toBeInTheDocument());

    const escopoSelect = screen.getAllByRole("combobox").find((s) => {
      const opts = Array.from((s as HTMLSelectElement).options).map((o) => o.value);
      return opts.includes("individual") && opts.includes("global");
    });
    expect(escopoSelect).toBeDefined();
    await userEvent.selectOptions(escopoSelect as HTMLSelectElement, "time");

    await waitFor(() => {
      expect(calledUrl).toContain("escopo=time");
    });
  });

  it("estado vazio com filtros", async () => {
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText(/Nenhuma meta cadastrada/i)).toBeInTheDocument();
    });
  });

  it("abre dialog 'Nova Meta' ao clicar no botão", async () => {
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => expect(screen.getByText(/Nova Meta/i)).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /Nova Meta/i }));

    expect(screen.getByText(/Criar meta/i)).toBeInTheDocument();
    // Quatro escopos disponíveis
    expect(screen.getByRole("button", { name: /Individual/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Time$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Função/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Global$/i })).toBeInTheDocument();
  });

  it("mostra erro 409 quando tenta criar duplicata", async () => {
    localServer.use(
      ...defaultHandlers(),
      http.get(`${API}/api/metas`, () => HttpResponse.json([])),
      http.post(`${API}/api/metas`, () =>
        HttpResponse.json(
          { message: "Já existe meta para este escopo + métrica + granularidade + período." },
          { status: 409 },
        ),
      ),
    );

    wrap();
    await userEvent.click(await screen.findByRole("button", { name: /Nova Meta/i }));

    // Seleciona "Global" pra simplificar (sem precisar de usuário/time/role)
    await userEvent.click(screen.getByRole("button", { name: /^Global$/i }));

    // Preenche valor
    const inputs = screen.getAllByPlaceholderText("0");
    await userEvent.type(inputs[0]!, "100");

    await userEvent.click(screen.getByRole("button", { name: /Criar meta/i }));

    await waitFor(() => {
      expect(screen.getByText(/Já existe meta/i)).toBeInTheDocument();
    });
  });
});
