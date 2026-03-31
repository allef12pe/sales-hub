import { useState } from "react";
import PeriodFilter from "./PeriodFilter";
import { DateRange } from "react-day-picker";
import { Usuario } from "@/hooks/useUsuarios";
import { Check, ChevronsUpDown, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

interface AtendimentoFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
  sdrs?: Usuario[];
  selectedSdrIds?: number[];
  onSdrChange?: (ids: number[]) => void;
  onClearAll?: () => void;
}

const AtendimentoFilters = ({
  dateRange,
  onDateRangeChange,
  sdrs = [],
  selectedSdrIds = [],
  onSdrChange,
  onClearAll,
}: AtendimentoFiltersProps) => {
  const [open, setOpen] = useState(false);

  const toggleSdr = (id: number) => {
    if (selectedSdrIds.includes(id)) {
      onSdrChange?.(selectedSdrIds.filter((s) => s !== id));
    } else {
      onSdrChange?.([...selectedSdrIds, id]);
    }
  };

  const clearAll = () => {
    onSdrChange?.([]);
  };

  const selectedNames = sdrs
    .filter((s) => selectedSdrIds.includes(s.id))
    .map((s) => s.nome);

  const buttonLabel =
    selectedSdrIds.length === 0
      ? "Todos os SDRs"
      : selectedSdrIds.length === 1
        ? selectedNames[0]
        : `${selectedSdrIds.length} SDRs selecionados`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter value={dateRange} onChange={onDateRangeChange} />

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-9 min-w-[180px] justify-between text-xs"
          >
            <span className="truncate">{buttonLabel}</span>
            {selectedSdrIds.length > 0 ? (
              <X
                className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  clearAll();
                }}
              />
            ) : (
              <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[240px] p-0">
          <Command>
            <CommandInput placeholder="Buscar SDR..." className="h-9 text-xs" />
            <CommandList>
              <CommandEmpty className="text-xs py-4">Nenhum SDR encontrado.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="todos"
                  onSelect={clearAll}
                  className="text-xs"
                >
                  <Check
                    className={cn(
                      "mr-2 h-3.5 w-3.5",
                      selectedSdrIds.length === 0 ? "opacity-100" : "opacity-0"
                    )}
                  />
                  Todos os SDRs
                </CommandItem>
                {sdrs.map((sdr) => (
                  <CommandItem
                    key={sdr.id}
                    value={sdr.nome}
                    onSelect={() => toggleSdr(sdr.id)}
                    className="text-xs"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3.5 w-3.5",
                        selectedSdrIds.includes(sdr.id) ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {sdr.nome}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedSdrIds.length >= 1 && (
        <div className="flex flex-wrap gap-1">
          {sdrs
            .filter((s) => selectedSdrIds.includes(s.id))
            .map((sdr) => (
              <Badge
                key={sdr.id}
                variant="secondary"
                className="text-[10px] h-6 gap-1 cursor-pointer"
                onClick={() => toggleSdr(sdr.id)}
              >
                {sdr.nome}
                <X className="h-3 w-3" />
              </Badge>
            ))}
        </div>
      )}

      {selectedSdrIds.length > 0 && onClearAll && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          onClick={onClearAll}
        >
          <RotateCcw className="h-3 w-3" />
          Limpar Filtros
        </Button>
      )}
    </div>
    </div>
  );
};

export default AtendimentoFilters;
