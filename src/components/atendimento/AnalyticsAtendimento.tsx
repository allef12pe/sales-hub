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
import type { AtendimentoReunioesBySdr, AtendimentoContatoBySdr } from "@/hooks/useAtendimentoDashboard";

type Granularity = "day" | "week" | "month";

interface AnalyticsAtendimentoProps {
  reunioesBySdr?: AtendimentoReunioesBySdr[];
  contatoBySdr?: AtendimentoContatoBySdr[];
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

const formatTempo = (hours: number): string => {
  if (hours <= 0) return "—";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
};

const AnalyticsAtendimento = ({ reunioesBySdr, contatoBySdr, isLoading }: AnalyticsAtendimentoProps) => {
  const [reunioesGran, setReunioesGran] = useState<Granularity>("month");
  const [contatoGran, setContatoGran] = useState<Granularity>("month");

  // Aggregate reunioes by granularity + SDR
  const reunioesRows = useMemo(() => {
    if (!reunioesBySdr?.length) return [];
    const map = new Map<string, { periodo: string; sdr: string; ra: number; rr: number; wons: number; order: string }>();
    for (const r of reunioesBySdr) {
      const bk = bucketKey(r.date, reunioesGran);
      const bo = bucketOrder(r.date, reunioesGran);
      const key = `${bo}|${r.sdr_nome}`;
      const existing = map.get(key);
      if (existing) {
        existing.ra += r.ra_count;
        existing.rr += r.rr_count;
        existing.wons += r.won_count;
      } else {
        map.set(key, { periodo: bk, sdr: r.sdr_nome, ra: r.ra_count, rr: r.rr_count, wons: r.won_count, order: bo });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.order.localeCompare(b.order) || a.sdr.localeCompare(b.sdr));
  }, [reunioesBySdr, reunioesGran]);

  // Aggregate contato by granularity + SDR
  const contatoRows = useMemo(() => {
    if (!contatoBySdr?.length) return [];
    const map = new Map<string, { periodo: string; sdr: string; semContato: number; contato: number; leadsTotal: number; tempoSum: number; tempoCount: number; order: string }>();
    for (const r of contatoBySdr) {
      const bk = bucketKey(r.date, contatoGran);
      const bo = bucketOrder(r.date, contatoGran);
      const key = `${bo}|${r.sdr_nome}`;
      const existing = map.get(key);
      if (existing) {
        existing.semContato += r.sem_contato;
        existing.contato += r.contato;
        existing.leadsTotal += r.leads_total;
        if (r.avg_tempo_horas > 0) {
          existing.tempoSum += r.avg_tempo_horas * r.contato;
          existing.tempoCount += r.contato;
        }
      } else {
        map.set(key, {
          periodo: bk,
          sdr: r.sdr_nome,
          semContato: r.sem_contato,
          contato: r.contato,
          leadsTotal: r.leads_total,
          tempoSum: r.avg_tempo_horas > 0 ? r.avg_tempo_horas * r.contato : 0,
          tempoCount: r.avg_tempo_horas > 0 ? r.contato : 0,
          order: bo,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => a.order.localeCompare(b.order) || a.sdr.localeCompare(b.sdr))
      .map((r) => ({
        periodo: r.periodo,
        sdr: r.sdr,
        semContato: r.semContato,
        contato: r.contato,
        taxa: r.leadsTotal > 0 ? ((r.contato / r.leadsTotal) * 100).toFixed(1) + "%" : "—",
        tempoMedio: r.tempoCount > 0 ? formatTempo(r.tempoSum / r.tempoCount) : "—",
      }));
  }, [contatoBySdr, contatoGran]);

  if (isLoading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Carregando dados...</div>;
  }

  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["reunioes-sdr"]} className="space-y-3">
        {/* 1. Reuniões por SDR */}
        <AccordionItem value="reunioes-sdr" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <div className="flex items-center justify-between w-full pr-2">
              <SectionHeader title="Reuniões por SDR" />
              <GranularityToggle value={reunioesGran} onChange={setReunioesGran} />
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "SDR", "QTD RA", "QTD RR", "Wons", "Taxa de Conversão"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i <= 1 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reunioesRows.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-xs text-muted-foreground py-4">Sem dados</TableCell></TableRow>
                  ) : reunioesRows.map((row, idx) => (
                    <TableRow key={idx} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-foreground">{row.sdr}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.ra}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.rr}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.wons}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">
                        {row.ra > 0 ? ((row.wons / row.ra) * 100).toFixed(1) + "%" : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 2. Contato por SDR */}
        <AccordionItem value="contato-sdr" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <div className="flex items-center justify-between w-full pr-2">
              <SectionHeader title="Contato por SDR" />
              <GranularityToggle value={contatoGran} onChange={setContatoGran} />
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "SDR", "Sem Contato", "Contato", "Taxa Efetividade", "Tempo Médio p/ Contato"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i <= 1 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contatoRows.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-xs text-muted-foreground py-4">Sem dados</TableCell></TableRow>
                  ) : contatoRows.map((row, idx) => (
                    <TableRow key={idx} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-foreground">{row.sdr}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{row.semContato}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.contato}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.taxa}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.tempoMedio}</TableCell>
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

export default AnalyticsAtendimento;
