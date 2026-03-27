import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";

type Tab = "new_lead" | "criacao";

const TABS: { key: Tab; label: string }[] = [
  { key: "new_lead", label: "POR NEW LEAD" },
  { key: "criacao", label: "POR CRIAÇÃO" },
];

const DATA: Record<Tab, { value: string; delta: string }> = {
  new_lead: { value: "12.3d", delta: "~1.5d" },
  criacao: { value: "8.7d", delta: "~0.8d" },
};

const TempoMedioFechamentoCard = () => {
  const [activeTab, setActiveTab] = useState<Tab>("new_lead");
  const current = DATA[activeTab];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Tempo Médio p/ Fechamento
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
          Tempo médio até o fechamento do deal
        </p>
      </CardContent>
    </Card>
  );
};

export default TempoMedioFechamentoCard;
