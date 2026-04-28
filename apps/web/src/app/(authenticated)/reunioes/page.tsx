"use client";

import { useCallback, useState } from "react";
import {
  useReunioes,
  ReuniaoCard,
  ReuniaoCardSkeleton,
  ReunioesFilters,
  ReunioesPagination,
} from "@/features/reunioes";

const SKELETON_COUNT = 12;

export default function ReunioesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useReunioes({
    page,
    pageSize: 24,
    search: search || undefined,
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleClear = useCallback(() => {
    setSearch("");
    setPage(1);
  }, []);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-bold">Reuniões</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gerencie e acompanhe todas as reuniões
          </p>
        </div>
      </div>

      {/* Filtros */}
      <ReunioesFilters
        search={search}
        onSearchChange={handleSearchChange}
        onClear={handleClear}
      />

      {/* Grid de cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <ReuniaoCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center py-16 text-sm text-destructive">
          Erro ao carregar reuniões. Verifique sua conexão e tente novamente.
        </div>
      ) : data?.data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
          <p className="font-medium text-foreground">Nenhuma reunião encontrada</p>
          {search && (
            <p className="text-sm text-muted-foreground">
              Nenhum resultado para &quot;{search}&quot;
            </p>
          )}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((reuniao) => (
            <ReuniaoCard key={reuniao.id} reuniao={reuniao} />
          ))}
        </div>
      ) : null}

      {/* Paginação */}
      {data && data.totalPages > 1 && (
        <ReunioesPagination
          page={page}
          totalPages={data.totalPages}
          total={data.total}
          pageSize={24}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
