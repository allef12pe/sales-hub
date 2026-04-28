import { describe, it, expect, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAuth } from "../hooks/use-auth";
import { useAuthStore } from "../store";

const mockUser = {
  id: "42",
  email: "vendedor@metodo12p.com.br",
  name: "João Vendedor",
  role: "sdr",
  avatarUrl: null,
};

describe("useAuth", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isLoading: true });
  });

  it("retorna isAuthenticated=false quando não há usuário", () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(true);
  });

  it("retorna isAuthenticated=true e user quando autenticado", () => {
    useAuthStore.setState({ user: mockUser, isLoading: false });

    const { result } = renderHook(() => useAuth());

    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  it("reflete mudanças do store reativamente", () => {
    const { result, rerender } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(false);

    useAuthStore.setState({ user: mockUser, isLoading: false });
    rerender();

    expect(result.current.isAuthenticated).toBe(true);
  });
});
