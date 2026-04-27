import { describe, it, expect, beforeEach } from "vitest";
import { useAuthStore, type AuthUser } from "../store";

const mockUser: AuthUser = {
  id: "42",
  email: "vendedor@metodo12p.com.br",
  name: "João Vendedor",
  role: "sdr",
  avatarUrl: null,
};

describe("useAuthStore", () => {
  beforeEach(() => {
    // Reseta o store para o estado inicial entre os testes
    useAuthStore.setState({ user: null, isLoading: true });
  });

  it("começa com user=null e isLoading=true", () => {
    const { user, isLoading } = useAuthStore.getState();
    expect(user).toBeNull();
    expect(isLoading).toBe(true);
  });

  it("setUser atualiza user e define isLoading=false", () => {
    useAuthStore.getState().setUser(mockUser);

    const { user, isLoading } = useAuthStore.getState();
    expect(user).toEqual(mockUser);
    expect(isLoading).toBe(false);
  });

  it("clearUser limpa user e define isLoading=false", () => {
    useAuthStore.getState().setUser(mockUser);
    useAuthStore.getState().clearUser();

    const { user, isLoading } = useAuthStore.getState();
    expect(user).toBeNull();
    expect(isLoading).toBe(false);
  });

  it("setLoading atualiza apenas isLoading", () => {
    useAuthStore.getState().setUser(mockUser);
    useAuthStore.getState().setLoading(true);

    const { user, isLoading } = useAuthStore.getState();
    expect(user).toEqual(mockUser); // user não muda
    expect(isLoading).toBe(true);
  });
});
