import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { AuthProvider } from "../provider";
import { useAuthStore } from "../store";
import * as apiModule from "@/shared/api/client";
import { ApiError } from "@/shared/api/client";

// Mock do fetch wrapper — evita chamadas reais de rede
vi.mock("@/shared/api/client", () => ({
  apiClient: { get: vi.fn() },
  ApiError: class ApiError extends Error {
    constructor(public statusCode: number, message: string) {
      super(message);
    }
  },
}));

const mockUser = {
  id: "42",
  email: "vendedor@metodo12p.com.br",
  name: "João",
  role: "sdr",
  avatarUrl: null,
};

describe("AuthProvider", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isLoading: true });
    vi.clearAllMocks();
  });

  it("hidrata o store quando GET /me retorna usuário", async () => {
    vi.mocked(apiModule.apiClient.get).mockResolvedValue(mockUser);

    render(
      <AuthProvider>
        <div />
      </AuthProvider>,
    );

    await waitFor(() => {
      const { user, isLoading } = useAuthStore.getState();
      expect(user).toEqual(mockUser);
      expect(isLoading).toBe(false);
    });
  });

  it("limpa o store quando GET /me retorna 401", async () => {
    vi.mocked(apiModule.apiClient.get).mockRejectedValue(
      new ApiError(401, "Unauthorized"),
    );

    render(
      <AuthProvider>
        <div />
      </AuthProvider>,
    );

    await waitFor(() => {
      const { user, isLoading } = useAuthStore.getState();
      expect(user).toBeNull();
      expect(isLoading).toBe(false);
    });
  });

  it("limpa o store em caso de erro de rede", async () => {
    vi.mocked(apiModule.apiClient.get).mockRejectedValue(
      new Error("Network error"),
    );

    render(
      <AuthProvider>
        <div />
      </AuthProvider>,
    );

    await waitFor(() => {
      const { user, isLoading } = useAuthStore.getState();
      expect(user).toBeNull();
      expect(isLoading).toBe(false);
    });
  });
});
