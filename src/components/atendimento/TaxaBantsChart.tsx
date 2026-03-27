import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Tab = "qualificados" | "desqualificados";

const TABS: { key: Tab; label: string; color: string }[] = [
  { key: "qualificados", label: "QUALIFICADOS", color: "#22c55e" },
  { key: "desqualificados", label: "DESQUALIFICADOS", color: "#ef4444" },
];

interface Props {
  bantComRa?: number;
  bantSemRa?: number;
  isLoading?: boolean;
}

const TaxaBantsChart = ({ bantComRa = 0, bantSemRa = 0, isLoading }: Props) => {
  const [activeTab, setActiveTab] = useState<Tab>("qualificados");
  const active = TABS.find((t) => t.key === activeTab)!;

  const total = bantComRa + bantSemRa;
  const count = activeTab === "qualificados" ? bantComRa : bantSemRa;
  const pct = total > 0 ? ((count / total) * 100).toFixed(1) : "0.0";

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex flex-col gap-2 mb-2">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
            <h4 className="text-sm font-bold text-foreground">Taxa de BANTs por Qualificação</h4>
            <div className="grid grid-cols-2 gap-0.5 self-start sm:self-auto sm:flex sm:flex-wrap sm:justify-end">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`w-full sm:w-auto text-[8px] font-bold px-2 py-0.5 rounded transition-colors whitespace-nowrap ${
                    activeTab === tab.key
                      ? "bg-foreground text-background"
                      : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">BANTs com ou sem Reunião Agendada</p>
        </div>

        {isLoading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : (
          <div className="flex flex-col items-center justify-center h-[200px] gap-3">
            <span className="text-5xl font-black" style={{ color: active.color }}>{pct}%</span>
            <p className="text-xs text-muted-foreground">
              {count.toLocaleString("pt-BR")} de {total.toLocaleString("pt-BR")} BANTs
            </p>
            <div className="w-full max-w-xs h-2 bg-muted/20 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.min(Number(pct), 100)}%`, backgroundColor: active.color }}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TaxaBantsChart;
