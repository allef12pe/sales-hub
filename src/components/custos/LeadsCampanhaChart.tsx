import { useMemo, useState } from "react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

type SortKey = "mql1" | "mql2" | "mql3" | "qualificado" | "desqualificado";
type SortDir = "desc" | "asc";

interface Props {
  dateRange?: DateRange;
}

const LeadsCampanhaChart = ({ dateRange }: Props) => {
  const [sortBy, setSortBy] = useState<SortKey>("qualificado");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const dateFrom = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined;
  const dateTo = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined;

  const { data: rawData, isLoading } = useQuery({
    queryKey: ["leads-by-campaign-classified", dateFrom, dateTo],
    queryFn: async () => {
      if (!dateFrom || !dateTo) return [];
      const { data, error } = await supabase.rpc("get_leads_by_campaign_classified", {
        start_date: dateFrom,
        end_date: dateTo,
      });
      if (error) throw error;
      return (data ?? []) as {
        campaign: string;
        mql1: number;
        mql2: number;
        mql3: number;
        desqualificado: number;
        total: number;
      }[];
    },
    enabled: !!dateFrom && !!dateTo,
  });

  const chartData = useMemo(() => {
    if (!rawData?.length) return [];
    const withQualificado = rawData.map((d) => ({
      ...d,
      qualificado: d.mql1 + d.mql2 + d.mql3,
    }));
    const sorted = [...withQualificado].sort((a, b) =>
      sortDir === "desc" ? b[sortBy] - a[sortBy] : a[sortBy] - b[sortBy]
    );
    return sorted.slice(0, 5).map((d) => ({
      name: d.campaign.length > 22 ? d.campaign.slice(0, 20) + "..." : d.campaign,
      mql1: d.mql1,
      mql2: d.mql2,
      mql3: d.mql3,
      desqualificado: d.desqualificado,
    }));
  }, [rawData, sortBy, sortDir]);

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6 gap-2 flex-wrap">
          <h3 className="text-sm font-bold text-foreground">Leads por Anúncio (Top 5)</h3>
          <div className="flex items-center gap-2">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
              <SelectTrigger className="h-7 text-[10px] w-[130px] border-border/30">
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
              <SelectTrigger className="h-7 text-[10px] w-[130px] border-border/30">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Maior → Menor</SelectItem>
                <SelectItem value="asc">Menor → Maior</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="h-[280px]">
          {isLoading ? (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">Carregando...</div>
          ) : chartData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">Sem dados</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" barSize={14} barGap={1}>
                <XAxis type="number" tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "hsl(0,0%,60%)", fontSize: 9 }}
                  width={130}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: 8, fontSize: 11 }}
                />
                <Legend verticalAlign="bottom" iconType="square" iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 12 }} />
                <Bar dataKey="mql1" stackId="a" fill="hsl(45,100%,50%)" name="MQL1" />
                <Bar dataKey="mql2" stackId="a" fill="hsl(30,90%,50%)" name="MQL2" />
                <Bar dataKey="mql3" stackId="a" fill="hsl(280,60%,55%)" name="MQL3" />
                <Bar dataKey="desqualificado" stackId="a" fill="hsl(0,0%,40%)" name="DESQUALIFICADO" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default LeadsCampanhaChart;
