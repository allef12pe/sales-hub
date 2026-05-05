import { create } from "zustand";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  avatarUrl: string | null;
  /** Unix timestamp (segundos) — quando o JWT expira. Usado pra agendar auto-logout. */
  tokenExp?: number | null;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  clearUser: () => void;
}

/**
 * Store Zustand para o estado de autenticação.
 * Hidratado pelo AuthProvider no mount via GET /api/auth/me.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true, // começa true — aguarda a verificação de sessão no mount

  setUser: (user) => set({ user, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
  clearUser: () => set({ user: null, isLoading: false }),
}));
