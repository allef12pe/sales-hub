import { useState } from "react";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface TextFilterProps {
  label: string;
  options: string[];
  selected: string[];
  onSelectionChange: (selected: string[]) => void;
}

export const TextColumnFilter = ({ label, options, selected, onSelectionChange }: TextFilterProps) => {
  const isFiltered = selected.length > 0 && selected.length < options.length;

  const toggleAll = () => {
    if (selected.length === options.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange([...options]);
    }
  };

  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onSelectionChange(selected.filter((s) => s !== value));
    } else {
      onSelectionChange([...selected, value]);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="inline-flex items-center gap-1 group">
          <span>{label}</span>
          <Filter className={cn("h-2.5 w-2.5 transition-colors", isFiltered ? "text-primary" : "text-muted-foreground/50 group-hover:text-muted-foreground")} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2" align="start">
        <div className="space-y-1">
          <button
            onClick={toggleAll}
            className="flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs hover:bg-muted/50 transition-colors"
          >
            <Checkbox checked={selected.length === options.length} className="h-3.5 w-3.5" />
            <span className="font-medium">Selecionar todos</span>
          </button>
          <div className="h-px bg-border/30 my-1" />
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => toggle(opt)}
              className="flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs hover:bg-muted/50 transition-colors"
            >
              <Checkbox checked={selected.includes(opt)} className="h-3.5 w-3.5" />
              <span>{opt}</span>
            </button>
          ))}
          {isFiltered && (
            <>
              <div className="h-px bg-border/30 my-1" />
              <button
                onClick={() => onSelectionChange([...options])}
                className="flex items-center gap-1.5 w-full px-2 py-1.5 rounded text-[10px] text-muted-foreground hover:bg-muted/50 transition-colors"
              >
                <X className="h-3 w-3" />
                Limpar filtro
              </button>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

interface NumericFilterProps {
  label: string;
  min: string;
  max: string;
  onMinChange: (val: string) => void;
  onMaxChange: (val: string) => void;
  onClear: () => void;
}

export const NumericColumnFilter = ({ label, min, max, onMinChange, onMaxChange, onClear }: NumericFilterProps) => {
  const isFiltered = min !== "" || max !== "";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="inline-flex items-center gap-1 group">
          <span>{label}</span>
          <Filter className={cn("h-2.5 w-2.5 transition-colors", isFiltered ? "text-primary" : "text-muted-foreground/50 group-hover:text-muted-foreground")} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-44 p-3" align="start">
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">Min</label>
            <Input
              type="number"
              placeholder="0"
              value={min}
              onChange={(e) => onMinChange(e.target.value)}
              className="h-7 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">Max</label>
            <Input
              type="number"
              placeholder="∞"
              value={max}
              onChange={(e) => onMaxChange(e.target.value)}
              className="h-7 text-xs"
            />
          </div>
          {isFiltered && (
            <Button variant="ghost" size="sm" className="w-full h-6 text-[10px]" onClick={onClear}>
              <X className="h-3 w-3 mr-1" />
              Limpar
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
