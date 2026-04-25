import { QueryClient } from "@tanstack/react-query";

/**
 * Instância singleton do QueryClient.
 * Configurações conservadoras para um painel administrativo:
 *   - staleTime 30s: evita refetch excessivo em navegação entre páginas
 *   - retry 1: falhas de rede tentam uma vez antes de mostrar erro
 *   - refetchOnWindowFocus false: dados de CRM não precisam de atualização
 *     automática ao refocar a janela
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,       // 30 segundos
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});
