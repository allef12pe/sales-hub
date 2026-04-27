"use client";

import { useAuthStore } from "../store";

/**
 * Hook principal de auth — use em qualquer client component.
 *
 * @example
 * const { user, isLoading, isAuthenticated } = useAuth()
 * if (isLoading) return <Spinner />
 * if (!isAuthenticated) return null
 */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
