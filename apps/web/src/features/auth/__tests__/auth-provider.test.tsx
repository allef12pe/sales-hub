import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { AuthProvider } from "../provider";
import { useAuthStore } from "../store";
import * as apiModule from "@/shared/api/client";
import { ApiError } from "@/shared/api/client";

// Mock do fetch wrapper — evita chamadas reais de rede
vi.mock("@/shared/api/client", () => ({
  apiClient: { get: vi.fn(), post: vi.fn().mockResolvedValue({}) },
  ApiError: class ApiError extends Error {
    constructor(public statusCode: number, message: string) {
      super(message);
    }
  },
}));

// Stub de window.location.href pra testar redirect do auto-logout
const originalLocation = window.location;
beforeEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, href: "" },
  });
});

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

  // ── Auto-logout via tokenExp ──────────────────────────────────────────

  describe("auto-logout via tokenExp", () => {
    it("agenda logout quando tokenExp futuro e dispara no momento exato", async () => {
      vi.useFakeTimers();
      const futureExp = Math.floor(Date.now() / 1000) + 60; // expira em 60s
      vi.mocked(apiModule.apiClient.get).mockResolvedValue({
        ...mockUser,
        tokenExp: futureExp,
      });

      render(
        <AuthProvider>
          <div />
        </AuthProvider>,
      );

      // Hidrata
      await vi.waitFor(() => {
        expect(useAuthStore.getState().user).toBeTruthy();
      });

      // Avança 60s + buffer → dispara timer
      await vi.advanceTimersByTimeAsync(61_000);

      expect(apiModule.apiClient.post).toHaveBeenCalledWith("/api/auth/logout");
      expect(window.location.href).toBe("/auth/login?reason=expired");
      expect(useAuthStore.getState().user).toBeNull();

      vi.useRealTimers();
    });

    it("dispara logout imediato quando tokenExp já passou", async () => {
      vi.useFakeTimers();
      const pastExp = Math.floor(Date.now() / 1000) - 10; // expirou há 10s
      vi.mocked(apiModule.apiClient.get).mockResolvedValue({
        ...mockUser,
        tokenExp: pastExp,
      });

      render(
        <AuthProvider>
          <div />
        </AuthProvider>,
      );

      // Hidrata + dispatch imediato (delay ≤ 0 → setTimeout(0))
      await vi.advanceTimersByTimeAsync(100);

      await vi.waitFor(() => {
        expect(window.location.href).toBe("/auth/login?reason=expired");
      });

      vi.useRealTimers();
    });

    it("não agenda timer quando tokenExp ausente (legacy)", async () => {
      vi.useFakeTimers();
      vi.mocked(apiModule.apiClient.get).mockResolvedValue(mockUser);

      render(
        <AuthProvider>
          <div />
        </AuthProvider>,
      );

      await vi.waitFor(() => {
        expect(useAuthStore.getState().user).toBeTruthy();
      });

      // Avança muito no tempo — sem tokenExp, nada deve disparar
      await vi.advanceTimersByTimeAsync(60 * 60 * 1000);

      expect(apiModule.apiClient.post).not.toHaveBeenCalled();
      expect(window.location.href).toBe("");

      vi.useRealTimers();
    });
  });
});
