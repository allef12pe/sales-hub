import { Card, CardContent } from "@/components/ui/card";
import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const DAILY_DATA = [
  { name: "10 Out", won: 120, leads: 320, noShow: 45 },
  { name: "15 Out", won: 180, leads: 410, noShow: 52 },
  { name: "19 Out", won: 210, leads: 580, noShow: 48 },
  { name: "24 Out", won: 350, leads: 720, noShow: 55 },
  { name: "30 Out", won: 480, leads: 950, noShow: 60 },
];

const WEEKLY_DATA = [
  { name: "S1", won: 520, leads: 1200, noShow: 180 },
  { name: "S2", won: 680, leads: 1450, noShow: 210 },
  { name: "S3", won: 780, leads: 1800, noShow: 195 },
  { name: "S4", won: 950, leads: 2100, noShow: 220 },
];

const CustoCampanhaChart = () => {
  const [period, setPeriod] = useState<"daily" | "weekly">("daily");
  const data = period === "daily" ? DAILY_DATA : WEEKLY_DATA;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold text-foreground">
            Custo por Campanha ao longo do tempo
          </h3>
          <div className="flex bg-muted rounded-md overflow-hidden">
            {(["daily", "weekly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  period === p
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p === "daily" ? "Daily" : "Weekly"}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(0,0%,14%)" />
              <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: "hsl(0,0%,98%)" }}
              />
              <Legend
                verticalAlign="top"
                align="left"
                iconType="circle"
                iconSize={6}
                wrapperStyle={{ fontSize: 10, paddingBottom: 12 }}
              />
              <Line type="monotone" dataKey="won" stroke="hsl(45,100%,50%)" strokeWidth={2.5} dot={false} name="WON" />
              <Line type="monotone" dataKey="leads" stroke="hsl(0,0%,60%)" strokeWidth={2} dot={false} name="LEADS" />
              <Line type="monotone" dataKey="noShow" stroke="hsl(0,80%,55%)" strokeWidth={1.5} dot={false} name="NO-SHOW" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustoCampanhaChart;
