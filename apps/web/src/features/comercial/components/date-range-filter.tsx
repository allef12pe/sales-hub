"use client";

import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export interface DateRange {
  /** ISO datetime: YYYY-MM-DDT00:00:00.000Z */
  startDate: string;
  /** ISO datetime: YYYY-MM-DDT00:00:00.000Z */
  endDate: string;
}

interface Props {
  value: DateRange;
  onChange: (next: DateRange) => void;
  /** Texto opcional acima dos inputs (default "Período") */
  label?: string;
  className?: string;
}

/** Converte ISO completo → YYYY-MM-DD (formato esperado pelo input type=date) */
function toInputDate(iso: string): string {
  return iso.split("T")[0] ?? "";
}

/** Converte YYYY-MM-DD → ISO completo UTC midnight */
function fromInputDate(yyyyMmDd: string): string {
  return `${yyyyMmDd}T00:00:00.000Z`;
}

export function DateRangeFilter({ value, onChange, label = "Período", className }: Props) {
  return (
    <div className={className ?? "flex flex-wrap items-end gap-3"}>
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">{label} — Início</Label>
        <Input
          type="date"
          value={toInputDate(value.startDate)}
          onChange={(e) =>
            onChange({ ...value, startDate: fromInputDate(e.target.value) })
          }
          className="w-44"
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Fim</Label>
        <Input
          type="date"
          value={toInputDate(value.endDate)}
          onChange={(e) =>
            onChange({ ...value, endDate: fromInputDate(e.target.value) })
          }
          className="w-44"
        />
      </div>
    </div>
  );
}
