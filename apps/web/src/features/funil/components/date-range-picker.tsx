"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/shared/lib/utils";

interface Props {
  value: DateRange | undefined;
  onChange: (range: DateRange | undefined) => void;
  className?: string;
}

const SHORTCUTS = [
  { label: "7d", days: 6 },
  { label: "15d", days: 14 },
  { label: "30d", days: 29 },
  { label: "90d", days: 89 },
];

export function DateRangePickerWithShortcuts({ value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);

  const formatRange = (r: DateRange | undefined): string => {
    if (!r?.from) return "Selecionar período";
    if (!r.to) return format(r.from, "dd MMM yyyy", { locale: ptBR });
    const sameYear = r.from.getFullYear() === r.to.getFullYear();
    return `${format(r.from, sameYear ? "dd MMM" : "dd MMM yyyy", { locale: ptBR })} - ${format(
      r.to,
      "dd MMM yyyy",
      { locale: ptBR },
    )}`;
  };

  const applyShortcut = (days: number) => {
    const to = new Date();
    const from = subDays(to, days);
    onChange({ from, to });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "justify-start text-left font-normal h-9 px-3",
            !value?.from && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          <span className="truncate">{formatRange(value)}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 bg-popover" align="start">
        <div className="flex flex-col sm:flex-row">
          <div className="border-r border-border p-3 flex sm:flex-col gap-1.5 min-w-[100px]">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 hidden sm:block">
              Atalhos
            </p>
            {SHORTCUTS.map((s) => (
              <Button
                key={s.label}
                variant="ghost"
                size="sm"
                className="justify-start text-xs h-7"
                onClick={() => applyShortcut(s.days)}
              >
                Últimos {s.label}
              </Button>
            ))}
          </div>
          <Calendar
            mode="range"
            defaultMonth={value?.from}
            selected={value}
            onSelect={onChange}
            numberOfMonths={2}
            locale={ptBR}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
