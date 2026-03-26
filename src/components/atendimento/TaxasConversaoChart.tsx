import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const DATA = [
  { dia: "SEG", ra: 45, noshow: 12, rr: 38 },
  { dia: "TER", ra: 52, noshow: 15, rr: 42 },
  { dia: "QUA", ra: 68, noshow: 18, rr: 55 },
  { dia: "QUI", ra: 72, noshow: 20, rr: 58 },
  { dia: "SEX", ra: 85, noshow: 22, rr: 65 },
  { dia: "SAB", ra: 30, noshow: 8, rr: 22 },
  { dia: "DOM", ra: 15, noshow: 5, rr: 10 },
];

type Tab = "ra" | "noshow" | "rr";

const TABS: { key: Tab; label: string; color: string }[] = [
  { key: "ra", label: "RA", color: "#facc15" },
  { key: "noshow", label: "NO-SHOW", color: "#ef4444" },
  { key: "rr", label: "RR", color: "#22c55e" },
];

const TaxasConversaoChart = () => {
  const [activeTab, setActiveTab] = useState<Tab>("ra");
  const active = TABS.find((t) => t.key === activeTab)!;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-sm font-bold text-foreground">Taxas de Conversão</h4>
            <p className="text-[10px] text-muted-foreground">Volume diário de conversões por categoria</p>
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

        <div className="flex items-center gap-2 mb-4">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: active.color }}
          />
          <span className="text-[10px] text-muted-foreground">Quantidade (Total)</span>
        </div>

        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DATA} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="dia" tick={{ fontSize: 10, fill: "#a1a1a1" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#a1a1a1" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 11,
                }}
              />
              <Bar dataKey={activeTab} fill={active.color} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default TaxasConversaoChart;
