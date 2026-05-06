/**
 * Integration tests — AdminColaboradoresPage
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/test/render-with-query";
import AdminColaboradoresPage from "@/app/(authenticated)/configuracoes/admin/colaboradores/page";

const API = "http://localhost:4000";
const localServer = setupServer();

beforeAll(() => localServer.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => localServer.resetHandlers());
afterAll(() => localServer.close());

const fakeColab = (overrides: Record<string, unknown> = {}) => ({
  id: "1",
  nome: "João Vendedor",
  apelido: null,
  email: "joao@empresa.com",
  fotoUrl: null,
  iconUrl: null,
  ativo: true,
  deletado: false,
  roleId: "2",
  roleNome: "SDR",
  times: [{ id: "10", nome: "Alpha" }],
  nutshellId: "100",
  temNutshell: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: null,
  ...overrides,
});

function defaultLookups() {
  return [
    http.get(`${API}/api/usuarios/funcoes`, () =>
      HttpResponse.json({
        data: [
          { id: "2", nome: "SDR", totalUsuarios: 10 },
          { id: "3", nome: "Closer", totalUsuarios: 5 },
        ],
      }),
    ),
    http.get(`${API}/api/usuarios/times`, () =>
      HttpResponse.json({
        data: [
          { id: "10", nome: "Alpha", membros: [] },
          { id: "20", nome: "Beta", membros: [] },
        ],
      }),
    ),
    http.get(`${API}/api/usuarios`, () => HttpResponse.json({ data: [] })),
  ];
}

function wrap() {
  const qc = createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <AdminColaboradoresPage />
    </QueryClientProvider>,
  );
}

describe("AdminColaboradoresPage — integração", () => {
  it("exibe lista de colaboradores com role e times", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () =>
        HttpResponse.json([fakeColab(), fakeColab({ id: "2", nome: "Maria Closer", roleNome: "Closer" })]),
      ),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText("João Vendedor")).toBeInTheDocument();
      expect(screen.getByText("Maria Closer")).toBeInTheDocument();
    });
    expect(screen.getAllByText("SDR").length).toBeGreaterThan(0);
  });

  it("exibe badge nutshell #ID quando temNutshell=true", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () =>
        HttpResponse.json([fakeColab({ nutshellId: "456", temNutshell: true })]),
      ),
    );

    wrap();
    await waitFor(() => expect(screen.getByText("#456")).toBeInTheDocument());
  });

  it("filtra por nome via campo de filtro", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () =>
        HttpResponse.json([
          fakeColab({ id: "1", nome: "João" }),
          fakeColab({ id: "2", nome: "Maria", email: "m@x.com" }),
        ]),
      ),
    );

    wrap();
    await waitFor(() => expect(screen.getByText("João")).toBeInTheDocument());

    const inputNome = screen.getByPlaceholderText(/Buscar nome/i);
    await userEvent.type(inputNome, "Maria");

    await waitFor(() => {
      expect(screen.queryByText("João")).not.toBeInTheDocument();
      expect(screen.getByText("Maria")).toBeInTheDocument();
    });
  });

  it("abre dialog 'Novo Colaborador' ao clicar", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => expect(screen.getByText(/Novo Colaborador/i)).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /Novo Colaborador/i }));

    expect(screen.getByText(/Criar colaborador/i)).toBeInTheDocument();
    expect(screen.getByText(/Também criar no Nutshell/i)).toBeInTheDocument();
  });

  it("abre dialog 'Importar do Nutshell'", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => expect(screen.getByText(/Importar do Nutshell/i)).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /Importar do Nutshell/i }));
    expect(screen.getAllByText(/Importar/i).length).toBeGreaterThan(0);
    expect(screen.getByPlaceholderText(/usuario@empresa.com/i)).toBeInTheDocument();
  });

  it("dialog Novo Colaborador exibe campos obrigatórios marcados", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () => HttpResponse.json([])),
    );

    wrap();
    await userEvent.click(await screen.findByRole("button", { name: /Novo Colaborador/i }));

    // Verifica labels com asterisco de obrigatório
    expect(screen.getByText(/Nome \*/)).toBeInTheDocument();
    expect(screen.getByText(/Email \*/)).toBeInTheDocument();
    expect(screen.getByText(/Role \*/)).toBeInTheDocument();
    expect(screen.getByText(/Times\/Grupos \*/)).toBeInTheDocument();
    // Botão Criar deve começar desabilitado (form vazio)
    const submitBtn = screen.getByRole("button", { name: /Criar colaborador/i });
    expect(submitBtn).toBeDisabled();
  });

  it("estado vazio quando lista vazia", async () => {
    localServer.use(
      ...defaultLookups(),
      http.get(`${API}/api/colaboradores`, () => HttpResponse.json([])),
    );

    wrap();
    await waitFor(() => {
      expect(screen.getByText(/Nenhum colaborador encontrado/i)).toBeInTheDocument();
    });
  });
});
