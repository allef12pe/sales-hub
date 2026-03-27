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

const NOVOS_LEADS = [
  { periodo: "Jan", mql1: 320, mql2: 210, mql3: 95, qualificado: 180, desqualificado: 45 },
  { periodo: "Fev", mql1: 410, mql2: 280, mql3: 120, qualificado: 230, desqualificado: 58 },
  { periodo: "Mar", mql1: 385, mql2: 250, mql3: 110, qualificado: 210, desqualificado: 52 },
  { periodo: "Abr", mql1: 520, mql2: 340, mql3: 155, qualificado: 290, desqualificado: 68 },
  { periodo: "Mai", mql1: 490, mql2: 310, mql3: 140, qualificado: 270, desqualificado: 62 },
  { periodo: "Jun", mql1: 610, mql2: 400, mql3: 185, qualificado: 350, desqualificado: 75 },
];

const LEADS_CAMPANHA = [
  { campanha: "Inbound LinkedIn", mql1: 1240, mql2: 890, mql3: 420, qualificado: 680, desqualificado: 85 },
  { campanha: "Outbound Email", mql1: 680, mql2: 510, mql3: 230, qualificado: 380, desqualificado: 120 },
  { campanha: "Paid Search (Google)", mql1: 2100, mql2: 1450, mql3: 680, qualificado: 1100, desqualificado: 195 },
  { campanha: "Partner Referrals", mql1: 340, mql2: 280, mql3: 150, qualificado: 220, desqualificado: 30 },
];

const FATURAMENTO_COLS = [
  "NÃO TEM", "- 30 MIL", "30 A 50 MIL", "50 A 100MIL", "100 A 250 MIL",
  "250 A 500 MIL", "500 MIL A 1 MILHÃO", "1 A 5 MILHÕES", "5 A 25 MILHÕES",
  "25 A 50 MILHÕES", "+50 MILHÕES",
];

const LEADS_FATURAMENTO = [
  { periodo: "Jan", values: [42, 85, 120, 95, 78, 45, 32, 18, 8, 3, 1] },
  { periodo: "Fev", values: [38, 92, 135, 110, 88, 52, 38, 22, 10, 4, 2] },
  { periodo: "Mar", values: [45, 88, 128, 102, 82, 48, 35, 20, 9, 3, 1] },
  { periodo: "Abr", values: [50, 105, 155, 130, 98, 62, 45, 28, 12, 5, 2] },
  { periodo: "Mai", values: [48, 98, 148, 122, 92, 58, 42, 25, 11, 4, 2] },
  { periodo: "Jun", values: [55, 115, 170, 145, 110, 68, 50, 32, 14, 6, 3] },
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

const AnalyticsLeads = () => {
  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["novos-leads"]} className="space-y-3">
        {/* 1. Novos Leads */}
        <AccordionItem value="novos-leads" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Novos Leads" />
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
                  {NOVOS_LEADS.map((row) => (
                    <TableRow key={row.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.periodo}</TableCell>
                      <TableCell className="text-xs py-3 font-bold text-foreground">{row.mql1 + row.mql2 + row.mql3 + row.qualificado + row.desqualificado}</TableCell>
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
                    {["Campanha", "MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[200px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {LEADS_CAMPANHA.map((row) => (
                    <TableRow key={row.campanha} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{row.campanha}</TableCell>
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

        {/* 3. Leads agrupados por faturamento */}
        <AccordionItem value="faturamento" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Leads agrupados por faturamento - por período" />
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
                      <TableHead key={col} className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold whitespace-nowrap min-w-[90px]">
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {LEADS_FATURAMENTO.map((row) => (
                    <TableRow key={row.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground sticky left-0 bg-card z-10">
                        {row.periodo}
                      </TableCell>
                      {row.values.map((val, i) => (
                        <TableCell key={i} className="text-xs py-3 text-muted-foreground whitespace-nowrap">
                          {val}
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
