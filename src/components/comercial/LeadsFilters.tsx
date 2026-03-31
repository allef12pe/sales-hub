import { useState } from "react";
import PeriodFilter from "./PeriodFilter";
import { DateRange } from "react-day-picker";
import { Check, ChevronsUpDown, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { LeadsDistinctSource } from "@/hooks/useLeadsDashboard";

interface LeadsFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
  campaigns?: string[];
  sources?: LeadsDistinctSource[];
  selectedCampaign?: string;
  onCampaignChange?: (value: string | undefined) => void;
  selectedSource?: string;
  onSourceChange?: (value: string | undefined) => void;
  onClearAll?: () => void;
}

const LeadsFilters = ({
  dateRange,
  onDateRangeChange,
  campaigns,
  sources,
  selectedCampaign,
  onCampaignChange,
  selectedSource,
  onSourceChange,
  onClearAll,
}: LeadsFiltersProps) => {
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);

  const selectedSourceName = sources?.find((s) => s.source_id === selectedSource)?.source_name;

  const hasActiveFilters = !!selectedCampaign || !!selectedSource;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter value={dateRange} onChange={onDateRangeChange} />

      {/* Campaign Combobox */}
      <Popover open={campaignOpen} onOpenChange={setCampaignOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={campaignOpen}
            className="w-[200px] h-9 text-xs justify-between font-normal"
          >
            <span className="truncate">
              {selectedCampaign || "Todas as Campanhas"}
            </span>
            {selectedCampaign ? (
              <X
                className="ml-1 h-3 w-3 shrink-0 opacity-50 hover:opacity-100"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCampaignChange?.(undefined);
                }}
              />
            ) : (
              <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[250px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Pesquisar campanha..." className="h-9 text-xs" />
            <CommandList>
              <CommandEmpty className="text-xs py-4">Nenhuma campanha encontrada</CommandEmpty>
              <CommandGroup>
                {(campaigns ?? []).map((c) => (
                  <CommandItem
                    key={c}
                    value={c}
                    className="text-xs"
                    onSelect={() => {
                      onCampaignChange?.(selectedCampaign === c ? undefined : c);
                      setCampaignOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3 w-3",
                        selectedCampaign === c ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">{c}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Source Combobox */}
      <Popover open={sourceOpen} onOpenChange={setSourceOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={sourceOpen}
            className="w-[200px] h-9 text-xs justify-between font-normal"
          >
            <span className="truncate">
              {selectedSourceName || "Todos os Sources"}
            </span>
            {selectedSource ? (
              <X
                className="ml-1 h-3 w-3 shrink-0 opacity-50 hover:opacity-100"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSourceChange?.(undefined);
                }}
              />
            ) : (
              <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[250px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Pesquisar source..." className="h-9 text-xs" />
            <CommandList>
              <CommandEmpty className="text-xs py-4">Nenhuma source encontrada</CommandEmpty>
              <CommandGroup>
                {(sources ?? []).map((s) => (
                  <CommandItem
                    key={s.source_id}
                    value={s.source_name}
                    className="text-xs"
                    onSelect={() => {
                      onSourceChange?.(selectedSource === s.source_id ? undefined : s.source_id);
                      setSourceOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3 w-3",
                        selectedSource === s.source_id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">{s.source_name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Clear Filters */}
      {hasActiveFilters && onClearAll && (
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
  );
};

export default LeadsFilters;
