/**
 * Integration tests — AdminFeriadosPage CRUD UI
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminFeriadosPage from "@/app/(authenticated)/configuracoes/admin/feriados/page";

const API = "http://localhost:4000";
const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());
afterAll(() => localServer.close());

const fakeFeriado = (overrides: Record<string, unknown> = {}) => ({
  data: "2026-12-25",
  descricao: "Natal",
  tipo: "nacional",
  createdAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

function wrap() {
  const qc = createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <AdminFeriadosPage />
    </QueryClientProvider>,
  );
}

describe("AdminFeriadosPage — integração", () => {
  it("exibe lista de feriados com data formatada", async () => {
    localServer.use(
      http.get(`${API}/api/feriados`, () =>
        HttpResponse.json([
          fakeFeriado(),
          fakeFeriado({ data: "2026-09-07", descricao: "Independência", tipo: "nacional" }),
        ]),
      ),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText("Natal")).toBeInTheDocument();
      expect(screen.getByText("Independência")).toBeInTheDocument();
      expect(screen.getByText("25/12/2026")).toBeInTheDocument();
    });
  });

  it("envia ano como query param ao filtrar", async () => {
    let calledUrl: string | null = null;
    localServer.use(
      http.get(`${API}/api/feriados`, ({ request }) => {
        calledUrl = request.url;
        return HttpResponse.json([]);
      }),
    );

    wrap();
    await waitFor(() => {
      expect(calledUrl).toContain("ano=");
    });
  });

  it("filtra por tipo via dropdown", async () => {
    let calledUrl: string | null = null;
    localServer.use(
      http.get(`${API}/api/feriados`, ({ request }) => {
        calledUrl = request.url;
        return HttpResponse.json([]);
      }),
    );

    wrap();
    await waitFor(() =>
      expect(screen.getByText(/Nenhum feriado encontrado/i)).toBeInTheDocument(),
    );

    const tipoSelect = screen.getAllByRole("combobox").find((s) => {
      const opts = Array.from((s as HTMLSelectElement).options).map((o) => o.value);
      return opts.includes("nacional") && opts.includes("empresa");
    });
    expect(tipoSelect).toBeDefined();
    await userEvent.selectOptions(tipoSelect as HTMLSelectElement, "empresa");

    await waitFor(() => {
      expect(calledUrl).toContain("tipo=empresa");
    });
  });

  it("estado vazio quando lista vazia", async () => {
    localServer.use(
      http.get(`${API}/api/feriados`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText(/Nenhum feriado encontrado/i)).toBeInTheDocument();
    });
  });

  it("abre dialog 'Novo Feriado' ao clicar no botão", async () => {
    localServer.use(
      http.get(`${API}/api/feriados`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => expect(screen.getByText(/Novo Feriado/i)).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /Novo Feriado/i }));

    expect(screen.getByText(/Criar feriado/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Ex: Natal/i)).toBeInTheDocument();
  });

  it("cria novo feriado e envia payload correto", async () => {
    let posted: { data: string; descricao: string; tipo: string } | null = null;
    localServer.use(
      http.get(`${API}/api/feriados`, () => HttpResponse.json([])),
      http.post(`${API}/api/feriados`, async ({ request }) => {
        posted = (await request.json()) as { data: string; descricao: string; tipo: string };
        return HttpResponse.json(fakeFeriado({ data: posted!.data, descricao: posted!.descricao }));
      }),
    );

    wrap();
    await userEvent.click(await screen.findByRole("button", { name: /Novo Feriado/i }));

    // O input type="date" não tem placeholder; pega via type
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    await userEvent.type(dateInput, "2026-11-15");
    await userEvent.type(screen.getByPlaceholderText(/Ex: Natal/i), "Proclamação");

    await userEvent.click(screen.getByRole("button", { name: /Criar feriado/i }));

    await waitFor(() => {
      expect(posted).toMatchObject({
        data: "2026-11-15",
        descricao: "Proclamação",
        tipo: "nacional",
      });
    });
  });

  it("mostra erro 409 quando tenta criar duplicata", async () => {
    localServer.use(
      http.get(`${API}/api/feriados`, () => HttpResponse.json([])),
      http.post(`${API}/api/feriados`, () =>
        HttpResponse.json(
          { message: "Já existe feriado cadastrado em 2026-12-25" },
          { status: 409 },
        ),
      ),
    );

    wrap();
    await userEvent.click(await screen.findByRole("button", { name: /Novo Feriado/i }));

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    await userEvent.type(dateInput, "2026-12-25");
    await userEvent.type(screen.getByPlaceholderText(/Ex: Natal/i), "Natal");

    await userEvent.click(screen.getByRole("button", { name: /Criar feriado/i }));

    await waitFor(() => {
      expect(screen.getByText(/Já existe feriado/i)).toBeInTheDocument();
    });
  });
});
