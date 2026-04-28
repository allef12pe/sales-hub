"use client";

import { useCallback, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useVendas, VendaCard, VendaCardSkeleton } from "@/features/vendas";
import { ReunioesPagination } from "@/features/reunioes";

const SKELETON_COUNT = 12;

export default function VendasPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState("");

  const { data, isLoading, isError } = useVendas({
    page,
    pageSize: 24,
    search: search || undefined,
  });

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setSearch(inputValue.trim());
    setPage(1);
  }, [inputValue]);

  const handleClear = useCallback(() => {
    setSearch("");
    setInputValue("");
    setPage(1);
  }, []);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-bold">Vendas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Negócios fechados e acompanhamento de contratos
          </p>
        </div>
      </div>

      {/* Filtros */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar por lead ou empresa..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="submit" size="sm">Buscar</Button>
        {search && (
          <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </form>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <VendaCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center py-16 text-sm text-destructive">
          Erro ao carregar vendas. Verifique sua conexão e tente novamente.
        </div>
      ) : data?.data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
          <p className="font-medium text-foreground">Nenhuma venda encontrada</p>
          {search && (
            <p className="text-sm text-muted-foreground">
              Nenhum resultado para &quot;{search}&quot;
            </p>
          )}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((venda) => (
            <VendaCard key={venda.id} venda={venda} />
          ))}
        </div>
      ) : null}

      {/* Paginação — reutiliza o componente genérico de reuniões */}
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
