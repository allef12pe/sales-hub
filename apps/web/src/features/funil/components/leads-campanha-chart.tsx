"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import type { LeadsByCampaignRow } from "@sales-hub/contracts";

type SortKey = "qualificado" | "mql1" | "mql2" | "mql3" | "desqualificado";
type SortDir = "desc" | "asc";

const COLORS = {
  mql1: "hsl(45, 100%, 50%)",
  mql2: "hsl(30, 90%, 50%)",
  mql3: "hsl(280, 60%, 55%)",
  desqualificado: "hsl(0, 0%, 40%)",
} as const;

interface Props {
  rows: LeadsByCampaignRow[];
  isLoading?: boolean;
}

function truncate(label: string, max = 22): string {
  return label.length > max ? `${label.slice(0, max)}…` : label;
}

export function LeadsCampanhaChart({ rows, isLoading }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("qualificado");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const top5 = useMemo(() => {
    const withScore = rows.map((r) => ({
      ...r,
      score: sortKey === "qualificado" ? r.mql1 + r.mql2 + r.mql3 : r[sortKey],
    }));
    withScore.sort((a, b) => (sortDir === "desc" ? b.score - a.score : a.score - b.score));
    return withScore.slice(0, 5).map((r) => ({
      ...r,
      campaignLabel: truncate(r.campaign),
    }));
  }, [rows, sortKey, sortDir]);

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3 flex-row flex items-center justify-between">
        <CardTitle className="text-sm font-semibold">Leads por Anúncio (Top 5)</CardTitle>
        <div className="flex gap-2">
          <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
            <SelectTrigger className="h-8 w-32 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="qualificado">Qualificado</SelectItem>
              <SelectItem value="mql1">MQL1</SelectItem>
              <SelectItem value="mql2">MQL2</SelectItem>
              <SelectItem value="mql3">MQL3</SelectItem>
              <SelectItem value="desqualificado">Desqualificado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortDir} onValueChange={(v) => setSortDir(v as SortDir)}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Maior → Menor</SelectItem>
              <SelectItem value="asc">Menor → Maior</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : top5.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">
            Sem dados de campanhas no período.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart
              layout="vertical"
              data={top5}
              margin={{ top: 5, right: 16, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 18%)" />
              <XAxis
                type="number"
                stroke="hsl(0 0% 60%)"
                fontSize={11}
              />
              <YAxis
                type="category"
                dataKey="campaignLabel"
                stroke="hsl(0 0% 60%)"
                fontSize={11}
                width={140}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(0 0% 7%)",
                  border: "1px solid hsl(0 0% 14%)",
                  borderRadius: 6,
                  fontSize: 12,
                }}
                cursor={{ fill: "hsl(0 0% 100% / 0.04)" }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="mql1" stackId="a" fill={COLORS.mql1} name="MQL1" />
              <Bar dataKey="mql2" stackId="a" fill={COLORS.mql2} name="MQL2" />
              <Bar dataKey="mql3" stackId="a" fill={COLORS.mql3} name="MQL3" />
              <Bar
                dataKey="desqualificado"
                stackId="a"
                fill={COLORS.desqualificado}
                name="Desqualificado"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
