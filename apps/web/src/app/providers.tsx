"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import { queryClient } from "@/shared/lib/query-client";
import { AuthProvider } from "@/features/auth";
import { NavigationProgress } from "@/shared/ui";

interface ProvidersProps {
  children: ReactNode;
}

/**
 * Providers globais do app.
 * Ordem importa: QueryClient deve envolver AuthProvider
 * para que os hooks TanStack Query funcionem dentro dele.
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <NavigationProgress />
      <AuthProvider>
        {children}
      </AuthProvider>
      {process.env.NODE_ENV !== "production" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
