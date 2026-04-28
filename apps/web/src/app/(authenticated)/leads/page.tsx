"use client";

import { useCallback, useState } from "react";
import {
  useLeads,
  LeadsTable,
  LeadsTableSkeleton,
  LeadsFilters,
  LeadsPagination,
} from "@/features/leads";

export default function LeadsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useLeads({ page, pageSize: 25, search: search || undefined });

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      setPage(1); // volta p/ primeira página ao buscar
    },
    [],
  );

  const handleClear = useCallback(() => {
    setSearch("");
    setPage(1);
  }, []);

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie e acompanhe os leads do funil comercial
          </p>
        </div>
      </div>

      {/* Filtros */}
      <LeadsFilters
        search={search}
        onSearchChange={handleSearchChange}
        onClear={handleClear}
      />

      {/* Tabela */}
      <div className="rounded-lg border bg-card">
        {isLoading ? (
          <LeadsTableSkeleton />
        ) : isError ? (
          <div className="flex items-center justify-center py-16 text-sm text-destructive">
            Erro ao carregar leads. Verifique sua conexão e tente novamente.
          </div>
        ) : data ? (
          <LeadsTable data={data} search={search} />
        ) : null}
      </div>

      {/* Paginação */}
      {data && data.totalPages > 1 && (
        <LeadsPagination
          page={page}
          totalPages={data.totalPages}
          total={data.total}
          pageSize={25}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
