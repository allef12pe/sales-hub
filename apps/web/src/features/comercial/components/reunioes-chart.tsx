"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface DataPoint {
  data: string;
  ra: number;
  rr: number;
  noShow: number;
}

interface Props {
  data: DataPoint[];
  title?: string;
}

function formatTick(value: string): string {
  const [, m, d] = value.split("-");
  return `${d}/${m}`;
}

export function ReunioesAreaChart({ data, title = "Reuniões por dia" }: Props) {
  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gradRA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradRR" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradNS" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 14%)" />
            <XAxis
              dataKey="data"
              tickFormatter={formatTick}
              tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(0 0% 7%)",
                border: "1px solid hsl(0 0% 14%)",
                borderRadius: "0.5rem",
                fontSize: 12,
              }}
              labelFormatter={(v) => `Dia ${formatTick(String(v))}`}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(value) =>
                value === "ra" ? "RA" : value === "rr" ? "RR" : "No-Show"
              }
            />
            <Area type="monotone" dataKey="ra" stroke="#3b82f6" fill="url(#gradRA)" strokeWidth={2} />
            <Area type="monotone" dataKey="rr" stroke="#10b981" fill="url(#gradRR)" strokeWidth={2} />
            <Area type="monotone" dataKey="noShow" stroke="#f59e0b" fill="url(#gradNS)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
