import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { useLead } from "../hooks/use-lead";
import * as apiModule from "@/shared/api/client";
import { createTestQueryClient } from "@/test/render-with-query";

vi.mock("@/shared/api/client", () => ({
  apiClient: { get: vi.fn() },
  ApiError: class ApiError extends Error {
    constructor(public statusCode: number, message: string) {
      super(message);
    }
  },
}));

const mockLeadDetail = {
  id: "1",
  leadNumber: "42",
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: null,
  empresa: "Empresa Ltda",
  faturamento: null,
  source: "google",
  campaign: null,
  possui100k: null,
  sdrName: null,
  status: { id: "1", status: "Novo", ordem: 1, descricao: null },
  etapa: null,
  tags: [],
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: null,
  sourceTag: null,
  pagina: null,
  duplicado: null,
  sdrId: null,
  closerId: null,
  assigneeId: null,
  creatorId: null,
};

describe("useLead", () => {
  beforeEach(() => vi.clearAllMocks());

  function wrapper({ children }: { children: React.ReactNode }) {
    return createElement(QueryClientProvider, { client: createTestQueryClient() }, children);
  }

  it("busca lead pelo leadNumber correto", async () => {
    vi.mocked(apiModule.apiClient.get).mockResolvedValue(mockLeadDetail);

    const { result } = renderHook(() => useLead("42"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiModule.apiClient.get).toHaveBeenCalledWith("/api/leads/42");
    expect(result.current.data?.leadNumber).toBe("42");
  });

  it("não dispara a query quando leadNumber está vazio", () => {
    const { result } = renderHook(() => useLead(""), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(apiModule.apiClient.get).not.toHaveBeenCalled();
  });

  it("entra em estado de erro quando a API rejeita", async () => {
    vi.mocked(apiModule.apiClient.get).mockRejectedValue(new Error("Not found"));

    const { result } = renderHook(() => useLead("999"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
