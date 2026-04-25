import { useState, useRef, useEffect } from "react";
import { Check, ChevronsUpDown, X, RotateCcw, Users, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";

interface UsuarioOption {
  id: number;
  nome: string;
}

interface TimeOption {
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
  usuarios?: UsuarioOption[];
  times?: TimeOption[];
  showUserFilters: boolean;
  selectedCampaign?: string;
  selectedSource?: string;
  selectedUserIds: number[];
  selectedTeamIds: number[];
  onCampaignChange: (v: string | undefined) => void;
  onSourceChange: (v: string | undefined) => void;
  onUserIdsChange: (ids: number[]) => void;
  onTeamIdsChange: (ids: number[]) => void;
  onClearAll: () => void;
}

export function LeadsFilters({
  campaigns, sources, usuarios, times, showUserFilters,
  selectedCampaign, selectedSource, selectedUserIds, selectedTeamIds,
  onCampaignChange, onSourceChange, onUserIdsChange, onTeamIdsChange, onClearAll,
}: Props) {
  const hasActive = !!selectedCampaign || !!selectedSource || selectedUserIds.length > 0 || selectedTeamIds.length > 0;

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
      {showUserFilters && (
        <>
          <MultiSelectFilter
            icon={<Users className="h-3 w-3 mr-1.5" />}
            placeholder="Usuários"
            items={(usuarios ?? []).map((u) => ({ value: u.id, label: u.nome }))}
            selected={selectedUserIds}
            onChange={onUserIdsChange}
          />
          <MultiSelectFilter
            icon={<Building2 className="h-3 w-3 mr-1.5" />}
            placeholder="Times"
            items={(times ?? []).map((t) => ({ value: t.id, label: t.nome }))}
            selected={selectedTeamIds}
            onChange={onTeamIdsChange}
          />
        </>
      )}
      {hasActive && (
        <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 text-muted-foreground" onClick={onClearAll}>
          <RotateCcw className="h-3 w-3" /> Limpar
        </Button>
      )}
    </div>
  );
}

/* Single-select combo filter (Campaign / Source) */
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

/* Multi-select checkbox filter (Users / Teams) */
function MultiSelectFilter({
  icon, placeholder, items, selected, onChange,
}: {
  icon: React.ReactNode;
  placeholder: string;
  items: { value: number; label: string }[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = search
    ? items.filter((i) => i.label.toLowerCase().includes(search.toLowerCase()))
    : items;

  const toggle = (id: number) => {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  };

  const label = selected.length > 0 ? `${placeholder} (${selected.length})` : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="h-8 text-xs justify-between font-normal min-w-[140px]">
          <span className="flex items-center truncate">
            {icon}
            {label}
          </span>
          {selected.length > 0 ? (
            <X className="ml-1 h-3 w-3 shrink-0 opacity-50 hover:opacity-100" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onChange([]); }} />
          ) : (
            <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[240px] p-0" align="start">
        <div className="p-2 border-b border-border">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar..."
            className="w-full h-7 text-xs bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="max-h-[220px] overflow-y-auto p-1">
          {filtered.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">Nenhum resultado</p>
          )}
          {filtered.map((item) => (
            <label
              key={item.value}
              className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-accent cursor-pointer text-xs"
            >
              <Checkbox
                checked={selected.includes(item.value)}
                onCheckedChange={() => toggle(item.value)}
                className="h-3.5 w-3.5"
              />
              <span className="truncate">{item.label}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
