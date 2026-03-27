import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Tab = "ra" | "noshow" | "rr";

const TABS: { key: Tab; label: string; color: string }[] = [
  { key: "ra", label: "RA", color: "#facc15" },
  { key: "noshow", label: "NO-SHOW", color: "#ef4444" },
  { key: "rr", label: "RR", color: "#22c55e" },
];

interface Props {
  leadsTotal?: number;
  raTotal?: number;
  noshowTotal?: number;
  rrTotal?: number;
  isLoading?: boolean;
}

const TaxasConversaoChart = ({ leadsTotal = 0, raTotal = 0, noshowTotal = 0, rrTotal = 0, isLoading }: Props) => {
  const [activeTab, setActiveTab] = useState<Tab>("ra");
  const active = TABS.find((t) => t.key === activeTab)!;

  const values: Record<Tab, number> = {
    ra: raTotal,
    noshow: noshowTotal,
    rr: rrTotal,
  };

  const count = values[activeTab];
  const pct = leadsTotal > 0 ? ((count / leadsTotal) * 100).toFixed(1) : "0.0";

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-sm font-bold text-foreground">Taxas de Conversão</h4>
            <p className="text-[10px] text-muted-foreground">Conversão por categoria vs Leads totais</p>
          </div>
          <div className="flex gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`text-[10px] font-bold px-3 py-1 rounded transition-colors ${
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

        {isLoading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : (
          <div className="flex flex-col items-center justify-center h-[200px] gap-3">
            <span className="text-5xl font-black" style={{ color: active.color }}>{pct}%</span>
            <p className="text-xs text-muted-foreground">
              {count.toLocaleString("pt-BR")} {active.label} / {leadsTotal.toLocaleString("pt-BR")} Leads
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

export default TaxasConversaoChart;
