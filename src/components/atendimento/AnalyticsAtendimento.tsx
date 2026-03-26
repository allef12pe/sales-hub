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

/* ── Mock Data ── */

const REUNIOES_SDR = [
  { periodo: "Jan", sdr: "Bob Silva", ra: 45, rr: 32, wons: 12, taxa: "26,7%" },
  { periodo: "Jan", sdr: "Carlos Lima", ra: 38, rr: 28, wons: 9, taxa: "23,7%" },
  { periodo: "Fev", sdr: "Bob Silva", ra: 52, rr: 40, wons: 15, taxa: "28,8%" },
  { periodo: "Fev", sdr: "Carlos Lima", ra: 41, rr: 30, wons: 11, taxa: "26,8%" },
  { periodo: "Mar", sdr: "Bob Silva", ra: 48, rr: 35, wons: 14, taxa: "29,2%" },
  { periodo: "Mar", sdr: "Carlos Lima", ra: 44, rr: 33, wons: 10, taxa: "22,7%" },
  { periodo: "Abr", sdr: "Bob Silva", ra: 55, rr: 42, wons: 18, taxa: "32,7%" },
  { periodo: "Abr", sdr: "Carlos Lima", ra: 47, rr: 36, wons: 13, taxa: "27,7%" },
];

const CONTATO_SDR = [
  { periodo: "Jan", sdr: "Bob Silva", semContato: 18, contato: 72, taxa: "80,0%", tempoMedio: "2h 15m" },
  { periodo: "Jan", sdr: "Carlos Lima", semContato: 25, contato: 60, taxa: "70,6%", tempoMedio: "3h 40m" },
  { periodo: "Fev", sdr: "Bob Silva", semContato: 15, contato: 85, taxa: "85,0%", tempoMedio: "1h 50m" },
  { periodo: "Fev", sdr: "Carlos Lima", semContato: 22, contato: 68, taxa: "75,6%", tempoMedio: "2h 55m" },
  { periodo: "Mar", sdr: "Bob Silva", semContato: 12, contato: 78, taxa: "86,7%", tempoMedio: "1h 30m" },
  { periodo: "Mar", sdr: "Carlos Lima", semContato: 20, contato: 65, taxa: "76,5%", tempoMedio: "3h 10m" },
  { periodo: "Abr", sdr: "Bob Silva", semContato: 10, contato: 90, taxa: "90,0%", tempoMedio: "1h 20m" },
  { periodo: "Abr", sdr: "Carlos Lima", semContato: 19, contato: 71, taxa: "78,9%", tempoMedio: "2h 45m" },
];

const REUNIAO_CLOSER = [
  { periodo: "Jan", closer: "David Alves", rr: 28, wons: 10, taxa: "35,7%" },
  { periodo: "Jan", closer: "Eduardo Santos", rr: 32, wons: 11, taxa: "34,4%" },
  { periodo: "Fev", closer: "David Alves", rr: 35, wons: 14, taxa: "40,0%" },
  { periodo: "Fev", closer: "Eduardo Santos", rr: 35, wons: 12, taxa: "34,3%" },
  { periodo: "Mar", closer: "David Alves", rr: 30, wons: 12, taxa: "40,0%" },
  { periodo: "Mar", closer: "Eduardo Santos", rr: 38, wons: 14, taxa: "36,8%" },
  { periodo: "Abr", closer: "David Alves", rr: 38, wons: 16, taxa: "42,1%" },
  { periodo: "Abr", closer: "Eduardo Santos", rr: 40, wons: 15, taxa: "37,5%" },
];

/* ── Reusable Components ── */

const SectionHeader = ({ title }: { title: string }) => (
  <div className="flex items-center justify-between w-full">
    <div className="flex items-center gap-2">
      <ArrowLeftRight className="h-4 w-4 text-primary" />
      <span className="text-sm font-bold text-foreground">{title}</span>
    </div>
    <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/50 mr-2">
      Data Breakdown
    </Badge>
  </div>
);

const AnalyticsAtendimento = () => {
  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["reunioes-sdr"]} className="space-y-3">
        {/* 1. Reuniões por SDR */}
        <AccordionItem value="reunioes-sdr" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Reuniões por SDR" />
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
                  {REUNIOES_SDR.map((row, idx) => (
                    <TableRow key={idx} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-foreground">{row.sdr}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.ra}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.rr}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.wons}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.taxa}</TableCell>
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
            <SectionHeader title="Contato por SDR" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "SDR", "QTD Sem Contato", "QTD Contato", "Taxa Efetividade", "Tempo Médio p/ Agendamento"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i <= 1 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CONTATO_SDR.map((row, idx) => (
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

        {/* 3. Reunião por Closer */}
        <AccordionItem value="reuniao-closer" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Reunião por Closer" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "Closer", "QTD RR", "Wons", "Taxa de Conversão"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i <= 1 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {REUNIAO_CLOSER.map((row, idx) => (
                    <TableRow key={idx} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-foreground">{row.closer}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{row.rr}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.wons}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{row.taxa}</TableCell>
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
