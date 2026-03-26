import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const TIME_SLOTS = ["08-12h", "12-18h", "18-00h"];

// Mock intensity data (0-4 scale)
const MOCK_HEATMAP: number[][] = [
  [3, 4, 3, 4, 3, 2, 1],
  [2, 2, 4, 2, 3, 1, 1],
  [1, 1, 2, 1, 2, 1, 0],
];

const INTENSITY_CLASSES = [
  "bg-primary/10",
  "bg-primary/25",
  "bg-primary/40",
  "bg-primary/60",
  "bg-primary/85",
];

const SeasonalityHeatmap = () => {
  const [mode, setMode] = useState<"Horário" | "Período">("Horário");

  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Seasonality Metrics
          </h3>
          <div className="flex rounded-md border border-border overflow-hidden">
            {(["Horário", "Período"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "px-3 py-1 text-[10px] font-medium transition-colors",
                  mode === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-1">
          {INTENSITY_CLASSES.map((cls, i) => (
            <div key={i} className={cn("w-3 h-3 rounded-sm", cls)} />
          ))}
        </div>

        {/* Grid */}
        <div className="space-y-0">
          {/* Header */}
          <div className="grid gap-1" style={{ gridTemplateColumns: `60px repeat(${DAYS.length}, 1fr)` }}>
            <div />
            {DAYS.map((d) => (
              <div key={d} className="text-center text-[9px] text-muted-foreground font-medium pb-2">
                {d}
              </div>
            ))}
          </div>

          {/* Rows */}
          {TIME_SLOTS.map((slot, rowIdx) => (
            <div
              key={slot}
              className="grid gap-1 mb-1"
              style={{ gridTemplateColumns: `60px repeat(${DAYS.length}, 1fr)` }}
            >
              <div className="flex items-center text-[9px] text-muted-foreground font-medium">
                {slot}
              </div>
              {DAYS.map((day, colIdx) => {
                const intensity = MOCK_HEATMAP[rowIdx]?.[colIdx] ?? 0;
                return (
                  <div
                    key={day}
                    className={cn(
                      "aspect-square rounded-sm transition-colors",
                      INTENSITY_CLASSES[intensity]
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SeasonalityHeatmap;
