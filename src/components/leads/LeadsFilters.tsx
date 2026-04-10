import { useState } from "react";
import { Check, ChevronsUpDown, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";

interface SdrOption {
  id: number;
  nome: string;
}

interface SourceOption {
  source_id: string;
  source_name: string;
}

interface Props {
  campaigns?: string[];
  sources?: SourceOption[];
  sdrs?: SdrOption[];
  showSdrFilter: boolean;
  selectedCampaign?: string;
  selectedSource?: string;
  selectedSdrId?: number;
  onCampaignChange: (v: string | undefined) => void;
  onSourceChange: (v: string | undefined) => void;
  onSdrChange: (v: number | undefined) => void;
  onClearAll: () => void;
}

export function LeadsFilters({
  campaigns, sources, sdrs, showSdrFilter,
  selectedCampaign, selectedSource, selectedSdrId,
  onCampaignChange, onSourceChange, onSdrChange, onClearAll,
}: Props) {
  const hasActive = !!selectedCampaign || !!selectedSource || !!selectedSdrId;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ComboFilter
        label="Campanha"
        placeholder="Todas as Campanhas"
        items={(campaigns ?? []).map((c) => ({ value: c, label: c }))}
        selected={selectedCampaign}
        onSelect={(v) => onCampaignChange(v)}
      />
      <ComboFilter
        label="Source"
        placeholder="Todos os Sources"
        items={(sources ?? []).map((s) => ({ value: s.source_id, label: s.source_name }))}
        selected={selectedSource}
        onSelect={(v) => onSourceChange(v)}
      />
      {showSdrFilter && (
        <ComboFilter
          label="SDR"
          placeholder="Todos os SDRs"
          items={(sdrs ?? []).map((s) => ({ value: String(s.id), label: s.nome }))}
          selected={selectedSdrId ? String(selectedSdrId) : undefined}
          onSelect={(v) => onSdrChange(v ? Number(v) : undefined)}
        />
      )}
      {hasActive && (
        <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 text-muted-foreground" onClick={onClearAll}>
          <RotateCcw className="h-3 w-3" /> Limpar
        </Button>
      )}
    </div>
  );
}

function ComboFilter({
  placeholder, items, selected, onSelect,
}: {
  label: string;
  placeholder: string;
  items: { value: string; label: string }[];
  selected?: string;
  onSelect: (v: string | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = items.find((i) => i.value === selected)?.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-[180px] h-8 text-xs justify-between font-normal">
          <span className="truncate">{selectedLabel || placeholder}</span>
          {selected ? (
            <X className="ml-1 h-3 w-3 shrink-0 opacity-50 hover:opacity-100" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSelect(undefined); }} />
          ) : (
            <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Pesquisar..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty className="text-xs py-4">Nenhum resultado</CommandEmpty>
            <CommandGroup>
              {items.map((item) => (
                <CommandItem key={item.value} value={item.label} className="text-xs" onSelect={() => { onSelect(selected === item.value ? undefined : item.value); setOpen(false); }}>
                  <Check className={cn("mr-2 h-3 w-3", selected === item.value ? "opacity-100" : "opacity-0")} />
                  <span className="truncate">{item.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
