import { describe, it, expect } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { createTestQueryClient } from "@/test/render-with-query";
import { QueryClientProvider } from "@tanstack/react-query";
import { useReuniao } from "../hooks/use-reuniao";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
  );
}

describe("useReuniao", () => {
  it("busca reunião pelo id correto", async () => {
    const { result } = renderHook(() => useReuniao("1"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.id).toBe("1");
    expect(result.current.data?.leadNome).toBe("João Empresário");
  });

  it("não dispara a query quando id está vazio", () => {
    const { result } = renderHook(() => useReuniao(""), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
  });

  it("entra em estado de erro quando a API rejeita", async () => {
    server.use(
      http.get("http://localhost:4000/api/reunioes/999", () => HttpResponse.error()),
    );

    const { result } = renderHook(() => useReuniao("999"), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
