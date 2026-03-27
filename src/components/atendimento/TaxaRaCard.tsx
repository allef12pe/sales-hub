import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

type Tab = "new_lead" | "bant";

const TABS: { key: Tab; label: string }[] = [
  { key: "new_lead", label: "NEW LEAD" },
  { key: "bant", label: "BANT" },
];

const DATA: Record<Tab, { value: string; delta: string }> = {
  new_lead: { value: "24.5%", delta: "~3%" },
  bant: { value: "31.2%", delta: "~5%" },
};

const TaxaRaCard = () => {
  const [activeTab, setActiveTab] = useState<Tab>("new_lead");
  const current = DATA[activeTab];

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
        <div className="flex items-baseline gap-3 mb-1">
          <span className="text-3xl font-black text-foreground">{current.value}</span>
          <span className="text-xs text-primary font-semibold">{current.delta}</span>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Conversão baseada em Leads Qualificados
        </p>
      </CardContent>
    </Card>
  );
};

export default TaxaRaCard;
