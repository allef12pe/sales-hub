import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useLogout } from "../hooks/use-logout";
import { useAuthStore } from "../store";
import * as apiModule from "@/shared/api/client";

vi.mock("@/shared/api/client", () => ({
  apiClient: { post: vi.fn() },
  ApiError: class ApiError extends Error {
    constructor(public statusCode: number, message: string) {
      super(message);
    }
  },
}));

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: mockPush }),
}));

const mockUser = {
  id: "42",
  email: "vendedor@metodo12p.com.br",
  name: "João Vendedor",
  role: "sdr",
  avatarUrl: null,
};

describe("useLogout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: mockUser, isLoading: false });
  });

  it("chama POST /api/auth/logout e limpa o store", async () => {
    vi.mocked(apiModule.apiClient.post).mockResolvedValue({});

    const { result } = renderHook(() => useLogout());
    await act(() => result.current.logout());

    expect(apiModule.apiClient.post).toHaveBeenCalledWith("/api/auth/logout");
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("redireciona para /auth/login após logout", async () => {
    vi.mocked(apiModule.apiClient.post).mockResolvedValue({});

    const { result } = renderHook(() => useLogout());
    await act(() => result.current.logout());

    expect(mockPush).toHaveBeenCalledWith("/auth/login");
  });

  it("limpa o store mesmo quando a API retorna erro de rede", async () => {
    vi.mocked(apiModule.apiClient.post).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useLogout());
    await act(() => result.current.logout());

    // Deve limpar o store e redirecionar mesmo assim
    expect(useAuthStore.getState().user).toBeNull();
    expect(mockPush).toHaveBeenCalledWith("/auth/login");
  });
});
