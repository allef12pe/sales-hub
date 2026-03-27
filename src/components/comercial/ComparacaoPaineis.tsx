import { useState, ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { ChevronDown, ChevronRight, BarChart3 } from "lucide-react";

/* ── Types ── */

export type ComparableMetric = {
  key: string;
  label: string;
  type: "number" | "percentage" | "currency";
  panelAData: { name: string; value: number }[];
  panelBData: { name: string; value: number }[];
};

/* ── Format helper ── */

const formatValue = (value: number, type: ComparableMetric["type"]) => {
  if (type === "currency") return `R$ ${value.toLocaleString("pt-BR")}`;
  if (type === "percentage") return `${value.toFixed(1)}%`;
  return value.toLocaleString("pt-BR");
};

/* ── Metric Comparison Card ── */

interface MetricComparisonProps {
  metric: ComparableMetric;
  panelFilters?: ReactNode;
}

const MetricComparison = ({ metric, panelFilters }: MetricComparisonProps) => {
  const totalA = metric.panelAData.reduce((s, d) => s + d.value, 0);
  const totalB = metric.panelBData.reduce((s, d) => s + d.value, 0);
  const diff = totalA - totalB;
  const diffPercent = totalB > 0 ? ((diff / totalB) * 100).toFixed(1) : "0";

  const diffBarData = [
    { name: "Painel A", value: totalA, fill: "hsl(var(--primary))" },
    { name: "Painel B", value: totalB, fill: "hsl(210, 100%, 60%)" },
  ];

  const [isOpen, setIsOpen] = useState(true);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border-border/30 bg-card">
        <CollapsibleTrigger asChild>
          <div className="flex items-center justify-between p-5 cursor-pointer hover:bg-muted/20 transition-colors rounded-t-lg">
            <div className="flex items-center gap-2">
              {isOpen ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform" />
              )}
              <h4 className="text-sm font-semibold text-foreground">{metric.label}</h4>
            </div>
            <Badge variant="outline" className="text-[10px]">
              {diff >= 0 ? "+" : ""}{diffPercent}%
            </Badge>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="p-5 pt-0 space-y-4">
            {/* Panels side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Panel A */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm bg-primary" />
                  <span className="text-xs font-bold text-primary">Painel A</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    Total: {formatValue(totalA, metric.type)}
                  </span>
                </div>
                {panelFilters}
                <div className="h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metric.panelAData} margin={{ left: 0, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" />
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} width={45} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                        formatter={(value: number) => [formatValue(value, metric.type), ""]}
                      />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Panel B */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "hsl(210, 100%, 60%)" }} />
                  <span className="text-xs font-bold" style={{ color: "hsl(210, 100%, 60%)" }}>Painel B</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    Total: {formatValue(totalB, metric.type)}
                  </span>
                </div>
                {panelFilters}
                <div className="h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metric.panelBData} margin={{ left: 0, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" />
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} width={45} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                        formatter={(value: number) => [formatValue(value, metric.type), ""]}
                      />
                      <Bar dataKey="value" fill="hsl(210, 100%, 60%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Difference bar */}
            <div className="h-[80px]">
              <p className="text-[10px] text-muted-foreground mb-1">Diferença</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={diffBarData} layout="vertical" margin={{ left: 10, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={(v) => formatValue(v, metric.type)}
                  />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={55} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "11px",
                    }}
                    formatter={(value: number) => [formatValue(value, metric.type), ""]}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                    {diffBarData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
};

/* ── Main Component ── */

interface ComparacaoPaineisProps {
  panelFilters?: ReactNode;
  availableMetrics?: ComparableMetric[];
}

const ComparacaoPaineis = ({ panelFilters, availableMetrics = [] }: ComparacaoPaineisProps) => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const toggleMetric = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectedMetrics = availableMetrics.filter((m) => selectedKeys.includes(m.key));

  return (
    <div className="space-y-6">
      {/* Metric selector */}
      <div className="flex flex-wrap items-center gap-2">
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              Selecionar Métricas
              <ChevronDown className="h-3 w-3 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[280px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar métrica..." className="text-xs" />
              <CommandList>
                <CommandEmpty className="text-xs p-4 text-muted-foreground">Nenhuma métrica encontrada.</CommandEmpty>
                <CommandGroup>
                  {availableMetrics.map((metric) => (
                    <CommandItem
                      key={metric.key}
                      onSelect={() => toggleMetric(metric.key)}
                      className="text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedKeys.includes(metric.key)}
                        className="mr-2 h-3.5 w-3.5"
                      />
                      {metric.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Selected badges */}
        {selectedMetrics.map((m) => (
          <Badge
            key={m.key}
            variant="secondary"
            className="text-[10px] cursor-pointer hover:bg-destructive/20"
            onClick={() => toggleMetric(m.key)}
          >
            {m.label} ✕
          </Badge>
        ))}

        {selectedKeys.length > 0 && (
          <Button variant="ghost" size="sm" className="h-7 text-[10px] text-muted-foreground" onClick={() => setSelectedKeys([])}>
            Limpar tudo
          </Button>
        )}
      </div>

      {/* Empty state */}
      {selectedMetrics.length === 0 && (
        <Card className="border-border/30 border-dashed bg-card/50">
          <CardContent className="p-12 text-center">
            <BarChart3 className="h-8 w-8 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">Selecione métricas acima para iniciar a comparação</p>
          </CardContent>
        </Card>
      )}

      {/* Metric cards */}
      {selectedMetrics.map((metric) => (
        <MetricComparison key={metric.key} metric={metric} panelFilters={panelFilters} />
      ))}
    </div>
  );
};

export default ComparacaoPaineis;
