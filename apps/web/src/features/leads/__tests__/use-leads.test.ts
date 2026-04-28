import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useLeads } from "../hooks/use-leads";
import * as apiModule from "@/shared/api/client";
import { createTestQueryClient } from "@/test/render-with-query";
import { QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";

vi.mock("@/shared/api/client", () => ({
  apiClient: { get: vi.fn() },
  ApiError: class ApiError extends Error {
    constructor(public statusCode: number, message: string) {
      super(message);
    }
  },
}));

const mockResponse = {
  data: [
    {
      id: "1",
      leadNumber: "42",
      nome: "João Empresário",
      email: "joao@empresa.com",
      telefone: "11999999999",
      empresa: "Empresa Ltda",
      faturamento: "500k-1M",
      source: "google",
      campaign: "leads-2024",
      possui100k: true,
      sdrName: "Ana SDR",
      status: { id: "1", status: "Novo", ordem: 1, descricao: null },
      etapa: { id: "2", nome: "Qualificado", ordem: 2, descricao: null },
      tags: ["importador"],
      createdAt: "2024-01-15T10:00:00.000Z",
      updatedAt: "2024-01-16T10:00:00.000Z",
    },
  ],
  page: 1,
  pageSize: 25,
  total: 1,
  totalPages: 1,
};

describe("useLeads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: createTestQueryClient() },
      children,
    );
  }

  it("retorna os dados da API quando a chamada tem sucesso", async () => {
    vi.mocked(apiModule.apiClient.get).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLeads({ page: 1, pageSize: 25 }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockResponse);
    expect(apiModule.apiClient.get).toHaveBeenCalledWith(
      "/api/leads",
      expect.objectContaining({ params: expect.objectContaining({ page: 1 }) }),
    );
  });

  it("passa search como parâmetro quando definido", async () => {
    vi.mocked(apiModule.apiClient.get).mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useLeads({ page: 1, pageSize: 25, search: "João" }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiModule.apiClient.get).toHaveBeenCalledWith(
      "/api/leads",
      expect.objectContaining({
        params: expect.objectContaining({ search: "João" }),
      }),
    );
  });

  it("entra em estado de erro quando a API rejeita", async () => {
    vi.mocked(apiModule.apiClient.get).mockRejectedValue(
      new Error("Network error"),
    );

    const { result } = renderHook(() => useLeads(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
