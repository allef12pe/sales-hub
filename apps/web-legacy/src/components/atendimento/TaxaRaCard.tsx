import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Tab = "new_lead" | "bant";

const TABS: { key: Tab; label: string }[] = [
  { key: "new_lead", label: "NEW LEAD" },
  { key: "bant", label: "BANT" },
];

interface Props {
  leadsTotal?: number;
  bantTotal?: number;
  raTotal?: number;
  isLoading?: boolean;
}

const TaxaRaCard = ({ leadsTotal = 0, bantTotal = 0, raTotal = 0, isLoading }: Props) => {
  const [activeTab, setActiveTab] = useState<Tab>("new_lead");

  const base = activeTab === "new_lead" ? leadsTotal : bantTotal;
  const pct = base > 0 ? ((raTotal / base) * 100).toFixed(1) : "0.0";

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Taxa de RA
          </p>
          <div className="flex gap-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`text-[8px] font-bold px-2 py-0.5 rounded transition-colors whitespace-nowrap ${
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
          <Skeleton className="h-9 w-24" />
        ) : (
          <>
            <div className="flex items-baseline gap-3 mb-1">
              <span className="text-3xl font-black text-foreground">{pct}%</span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {raTotal.toLocaleString("pt-BR")} RA / {base.toLocaleString("pt-BR")} {activeTab === "new_lead" ? "Leads" : "BANTs"}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TaxaRaCard;
