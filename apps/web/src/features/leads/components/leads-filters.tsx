"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";

interface LeadsFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  onClear: () => void;
}

const DEBOUNCE_MS = 400;

export function LeadsFilters({ search, onSearchChange, onClear }: LeadsFiltersProps) {
  const [localSearch, setLocalSearch] = useState(search);

  // Sincroniza quando o pai limpa os filtros
  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  // Debounce: só propaga após o usuário parar de digitar
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange]);

  const handleClear = useCallback(() => {
    setLocalSearch("");
    onClear();
  }, [onClear]);

  const hasActiveFilters = localSearch.trim().length > 0;

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome, e-mail ou empresa..."
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={handleClear}>
          <X className="h-4 w-4 mr-1" />
          Limpar
        </Button>
      )}
    </div>
  );
}
