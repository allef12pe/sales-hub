import { useState } from "react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const SHORTCUTS = [
  { label: "7d", days: 7 },
  { label: "15d", days: 15 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
];

interface PeriodFilterProps {
  value?: DateRange;
  onChange?: (range: DateRange | undefined) => void;
}

const PeriodFilter = ({ value, onChange }: PeriodFilterProps) => {
  const [internalDate, setInternalDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const date = value ?? internalDate;
  const setDate = onChange ?? setInternalDate;

  const handleShortcut = (days: number) => {
    setDate({ from: subDays(new Date(), days), to: new Date() });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "h-9 text-xs justify-start font-normal min-w-[200px]",
            !date && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-3.5 w-3.5" />
          {date?.from ? (
            date.to ? (
              <>
                {format(date.from, "dd MMM", { locale: ptBR })} -{" "}
                {format(date.to, "dd MMM yyyy", { locale: ptBR })}
              </>
            ) : (
              format(date.from, "dd MMM yyyy", { locale: ptBR })
            )
          ) : (
            <span>Selecionar período</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex gap-1 p-2 border-b border-border/30">
          {SHORTCUTS.map((s) => (
            <Button
              key={s.label}
              variant="ghost"
              size="sm"
              className="h-7 text-[10px] px-2"
              onClick={() => handleShortcut(s.days)}
            >
              {s.label}
            </Button>
          ))}
        </div>
        <Calendar
          initialFocus
          mode="range"
          defaultMonth={date?.from}
          selected={date}
          onSelect={setDate}
          numberOfMonths={2}
          className={cn("p-3 pointer-events-auto")}
          locale={ptBR}
        />
      </PopoverContent>
    </Popover>
  );
};

export default PeriodFilter;
