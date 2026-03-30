import { useState } from "react";
import PeriodFilter from "./PeriodFilter";
import { DateRange } from "react-day-picker";
import { Usuario } from "@/hooks/useUsuarios";
import { Check, ChevronsUpDown } from "lucide-react";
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

interface AtendimentoFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
  sdrs?: Usuario[];
  selectedSdrId?: number | null;
  onSdrChange?: (id: number | null) => void;
}

const AtendimentoFilters = ({
  dateRange,
  onDateRangeChange,
  sdrs = [],
  selectedSdrId,
  onSdrChange,
}: AtendimentoFiltersProps) => {
  const [open, setOpen] = useState(false);

  const selectedSdr = sdrs.find((s) => s.id === selectedSdrId);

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
            {selectedSdr ? selectedSdr.nome : "Todos os SDRs"}
            <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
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
                  onSelect={() => {
                    onSdrChange?.(null);
                    setOpen(false);
                  }}
                  className="text-xs"
                >
                  <Check
                    className={cn(
                      "mr-2 h-3.5 w-3.5",
                      selectedSdrId === null ? "opacity-100" : "opacity-0"
                    )}
                  />
                  Todos os SDRs
                </CommandItem>
                {sdrs.map((sdr) => (
                  <CommandItem
                    key={sdr.id}
                    value={sdr.nome}
                    onSelect={() => {
                      onSdrChange?.(sdr.id);
                      setOpen(false);
                    }}
                    className="text-xs"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3.5 w-3.5",
                        selectedSdrId === sdr.id ? "opacity-100" : "opacity-0"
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
    </div>
  );
};

export default AtendimentoFilters;
