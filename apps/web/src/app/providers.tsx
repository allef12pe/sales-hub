"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import { queryClient } from "@/shared/lib/query-client";

interface ProvidersProps {
  children: ReactNode;
}

/**
 * Providers globais do app.
 * Deve ser client component — não pode ser async.
 *
 * Adicionados conforme necessidade:
 *   - QueryClientProvider (TanStack Query)
 *   - ReactQueryDevtools (apenas em dev)
 *   - AuthProvider (Dia 4)
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV !== "production" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
