import { describe, it, expect } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { mockReunioesListResponse } from "@/test/msw/handlers";
import { createTestQueryClient } from "@/test/render-with-query";
import { QueryClientProvider } from "@tanstack/react-query";
import { useReunioes } from "../hooks/use-reunioes";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
  );
}

describe("useReunioes", () => {
  it("retorna os dados da API quando a chamada tem sucesso", async () => {
    const { result } = renderHook(() => useReunioes(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.total).toBe(1);
    expect(result.current.data?.data[0]?.leadNome).toBe("João Empresário");
  });

  it("passa search como parâmetro quando definido", async () => {
    let capturedSearch: string | null = null;

    server.use(
      http.get("http://localhost:4000/api/reunioes", ({ request }) => {
        capturedSearch = new URL(request.url).searchParams.get("search");
        return HttpResponse.json(mockReunioesListResponse);
      }),
    );

    const { result } = renderHook(() => useReunioes({ search: "João" }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedSearch).toBe("João");
  });

  it("entra em estado de erro quando a API rejeita", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes", () => HttpResponse.error()),
    );

    const { result } = renderHook(() => useReunioes(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
