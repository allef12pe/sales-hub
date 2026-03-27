import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const DATA = [
  { dia: "SEG", qualificados: 32, desqualificados: 18, repescagem: 8 },
  { dia: "TER", qualificados: 45, desqualificados: 22, repescagem: 12 },
  { dia: "QUA", qualificados: 38, desqualificados: 28, repescagem: 10 },
  { dia: "QUI", qualificados: 52, desqualificados: 15, repescagem: 14 },
  { dia: "SEX", qualificados: 60, desqualificados: 20, repescagem: 16 },
  { dia: "SAB", qualificados: 20, desqualificados: 10, repescagem: 5 },
  { dia: "DOM", qualificados: 12, desqualificados: 8, repescagem: 3 },
];

type Tab = "qualificados" | "desqualificados" | "repescagem";

const TABS: { key: Tab; label: string; color: string }[] = [
  { key: "qualificados", label: "QUALIFICADOS", color: "#22c55e" },
  { key: "desqualificados", label: "DESQUALIFICADOS", color: "#ef4444" },
  { key: "repescagem", label: "REPESCAGEM", color: "#f59e0b" },
];

const TaxaBantsChart = () => {
  const [activeTab, setActiveTab] = useState<Tab>("qualificados");
  const active = TABS.find((t) => t.key === activeTab)!;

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
          <p className="text-[10px] text-muted-foreground">Distribuição diária de BANTs qualificados e desqualificados</p>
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

export default TaxaBantsChart;
