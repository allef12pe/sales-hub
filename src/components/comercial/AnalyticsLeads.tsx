import { useMemo, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight } from "lucide-react";
import { format, startOfWeek, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { LeadsByDate, LeadsCampaignClassified, LeadsFaturamentoByDate } from "@/hooks/useLeadsDashboard";

type Granularity = "day" | "week" | "month";

interface AnalyticsLeadsProps {
  byDate?: LeadsByDate[];
  campaignClassified?: LeadsCampaignClassified[];
  faturamentoByDate?: LeadsFaturamentoByDate[];
  isLoading?: boolean;
}

const bucketKey = (dateStr: string, g: Granularity): string => {
  const d = new Date(dateStr + "T00:00:00");
  if (g === "day") return format(d, "dd/MM/yy", { locale: ptBR });
  if (g === "week") return format(startOfWeek(d, { weekStartsOn: 1 }), "'Sem' dd/MM", { locale: ptBR });
  return format(startOfMonth(d), "MMM/yy", { locale: ptBR });
};

const bucketOrder = (dateStr: string, g: Granularity): string => {
  const d = new Date(dateStr + "T00:00:00");
  if (g === "day") return dateStr;
  if (g === "week") return format(startOfWeek(d, { weekStartsOn: 1 }), "yyyy-MM-dd");
  return format(startOfMonth(d), "yyyy-MM-dd");
};

const SectionHeader = ({ title }: { title: string }) => (
  <div className="flex items-center justify-between w-full">
    <div className="flex items-center gap-2">
      <ArrowLeftRight className="h-4 w-4 text-primary" />
      <span className="text-sm font-bold text-foreground">{title}</span>
    </div>
  </div>
);

const GranularityToggle = ({ value, onChange }: { value: Granularity; onChange: (g: Granularity) => void }) => (
  <div className="flex gap-1">
    {([
      { value: "day" as const, label: "Dia" },
      { value: "week" as const, label: "Semana" },
      { value: "month" as const, label: "Mês" },
    ]).map((g) => (
      <Badge
        key={g.value}
        variant={value === g.value ? "default" : "outline"}
        className="cursor-pointer text-[10px] px-2 py-0.5"
        onClick={(e) => { e.stopPropagation(); onChange(g.value); }}
      >
        {g.label}
      </Badge>
    ))}
  </div>
);

const FATURAMENTO_COLS = [
  { key: "nao_tem", label: "NÃO TEM" },
  { key: "menos_30k", label: "- 30 MIL" },
  { key: "f_30_50k", label: "30 A 50 MIL" },
  { key: "f_50_100k", label: "50 A 100MIL" },
  { key: "f_100_250k", label: "100 A 250 MIL" },
  { key: "f_250_500k", label: "250 A 500 MIL" },
  { key: "f_500k_1m", label: "500 MIL A 1 MILHÃO" },
  { key: "f_1_5m", label: "1 A 5 MILHÕES" },
  { key: "f_5_25m", label: "5 A 25 MILHÕES" },
  { key: "f_25_50m", label: "25 A 50 MILHÕES" },
  { key: "f_50m_mais", label: "+50 MILHÕES" },
  { key: "sem_info", label: "SEM INFO" },
] as const;

type FatKey = typeof FATURAMENTO_COLS[number]["key"];

const AnalyticsLeads = ({ byDate, campaignClassified, faturamentoByDate, isLoading }: AnalyticsLeadsProps) => {
  const [leadsGranularity, setLeadsGranularity] = useState<Granularity>("month");
  const [fatGranularity, setFatGranularity] = useState<Granularity>("month");

  const novosLeadsRows = useMemo(() => {
    if (!byDate?.length) return [];
    const buckets: Record<string, { order: string; mql1: number; mql2: number; mql3: number; descarte: number }> = {};
    for (const row of byDate) {
      const key = bucketKey(row.date, leadsGranularity);
      if (!buckets[key]) buckets[key] = { order: row.date, mql1: 0, mql2: 0, mql3: 0, descarte: 0 };
      buckets[key].mql1 += row.mql1;
      buckets[key].mql2 += row.mql2;
      buckets[key].mql3 += row.mql3;
      buckets[key].descarte += row.descarte;
      const ord = bucketOrder(row.date, leadsGranularity);
      if (ord < buckets[key].order) buckets[key].order = ord;
    }
    return Object.entries(buckets)
      .sort(([, a], [, b]) => a.order.localeCompare(b.order))
      .map(([periodo, b]) => {
        const qualificado = b.mql1 + b.mql2 + b.mql3;
        return { periodo, mql1: b.mql1, mql2: b.mql2, mql3: b.mql3, qualificado, desqualificado: b.descarte, total: qualificado + b.descarte };
      });
  }, [byDate, leadsGranularity]);

  const fatRows = useMemo(() => {
    if (!faturamentoByDate?.length) return [];
    const buckets: Record<string, { order: string; values: Record<FatKey, number> }> = {};
    for (const row of faturamentoByDate) {
      const key = bucketKey(row.date, fatGranularity);
      if (!buckets[key]) {
        const values = {} as Record<FatKey, number>;
        FATURAMENTO_COLS.forEach((c) => (values[c.key] = 0));
        buckets[key] = { order: row.date, values };
      }
      FATURAMENTO_COLS.forEach((c) => {
        buckets[key].values[c.key] += (row as any)[c.key] ?? 0;
      });
      const ord = bucketOrder(row.date, fatGranularity);
      if (ord < buckets[key].order) buckets[key].order = ord;
    }
    return Object.entries(buckets)
      .sort(([, a], [, b]) => a.order.localeCompare(b.order))
      .map(([periodo, b]) => ({ periodo, ...b.values }));
  }, [faturamentoByDate, fatGranularity]);

  const emptyMsg = (
    <TableRow>
      <TableCell colSpan={20} className="text-center text-xs text-muted-foreground py-8">
        {isLoading ? "Carregando..." : "Sem dados no período"}
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["novos-leads"]} className="space-y-3">
        {/* 1. Novos Leads */}
        <AccordionItem value="novos-leads" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <div className="flex items-center justify-between w-full pr-2">
              <SectionHeader title="Novos Leads" />
              <GranularityToggle value={leadsGranularity} onChange={setLeadsGranularity} />
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "Total de Leads", "MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[140px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {novosLeadsRows.length === 0 ? emptyMsg : novosLeadsRows.map((row) => (
                    <TableRow key={row.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 font-bold text-foreground">{row.total}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql1}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql2}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql3}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.qualificado}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{row.desqualificado}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 2. Leads Por Campanha */}
        <AccordionItem value="campanha" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Leads Por Campanha" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Campanha", "Total", "MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[200px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(!campaignClassified || campaignClassified.length === 0) ? emptyMsg : campaignClassified.map((row) => (
                    <TableRow key={row.campaign} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.campaign}</TableCell>
                      <TableCell className="text-xs py-3 font-bold text-foreground">{row.total}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql1}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql2}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.mql3}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.mql1 + row.mql2 + row.mql3}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{row.desqualificado}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 3. Leads agrupados por faturamento */}
        <AccordionItem value="faturamento" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <div className="flex items-center justify-between w-full pr-2">
              <SectionHeader title="Leads faturamento" />
              <GranularityToggle value={fatGranularity} onChange={setFatGranularity} />
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold w-[100px] sticky left-0 bg-card z-10">
                      Período
                    </TableHead>
                    {FATURAMENTO_COLS.map((col) => (
                      <TableHead key={col.key} className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold whitespace-nowrap min-w-[90px]">
                        {col.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fatRows.length === 0 ? emptyMsg : fatRows.map((row) => (
                    <TableRow key={row.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground sticky left-0 bg-card z-10">
                        {row.periodo}
                      </TableCell>
                      {FATURAMENTO_COLS.map((col) => (
                        <TableCell key={col.key} className="text-xs py-3 text-muted-foreground whitespace-nowrap">
                          {(row as any)[col.key]}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default AnalyticsLeads;
