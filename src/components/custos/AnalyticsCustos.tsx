import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeftRight } from "lucide-react";

/* ── Mock Data ── */

const CUSTO_PERIODO = [
  { periodo: "Jan", qtdLeads: 320, precoLead: 12.5, qtdQual: 180, precoQual: 22.2, qtdDesq: 45, precoDesq: 88.9 },
  { periodo: "Fev", qtdLeads: 410, precoLead: 11.2, qtdQual: 230, precoQual: 20.0, qtdDesq: 58, precoDesq: 79.3 },
  { periodo: "Mar", qtdLeads: 385, precoLead: 11.8, qtdQual: 210, precoQual: 21.6, qtdDesq: 52, precoDesq: 87.3 },
  { periodo: "Abr", qtdLeads: 520, precoLead: 10.4, qtdQual: 290, precoQual: 18.6, qtdDesq: 68, precoDesq: 79.4 },
  { periodo: "Mai", qtdLeads: 490, precoLead: 10.8, qtdQual: 270, precoQual: 19.6, qtdDesq: 62, precoDesq: 85.5 },
  { periodo: "Jun", qtdLeads: 610, precoLead: 9.5, qtdQual: 350, precoQual: 16.6, qtdDesq: 75, precoDesq: 77.3 },
];

const CUSTO_CAMPANHA = [
  { nome: "Inbound LinkedIn", qtdLeads: 1240, precoLead: 8.5, qtdQual: 680, precoQual: 15.5, qtdDesq: 85, precoDesq: 124.0 },
  { nome: "Outbound Email", qtdLeads: 680, precoLead: 14.2, qtdQual: 380, precoQual: 25.4, qtdDesq: 120, precoDesq: 80.5 },
  { nome: "Paid Search (Google)", qtdLeads: 2100, precoLead: 6.8, qtdQual: 1100, precoQual: 13.0, qtdDesq: 195, precoDesq: 73.3 },
  { nome: "Partner Referrals", qtdLeads: 340, precoLead: 18.5, qtdQual: 220, precoQual: 28.6, qtdDesq: 30, precoDesq: 210.0 },
];

const CUSTO_CONJUNTO = [
  { nome: "Conjunto A - Awareness", qtdLeads: 890, precoLead: 9.2, qtdQual: 420, precoQual: 19.5, qtdDesq: 65, precoDesq: 126.0 },
  { nome: "Conjunto B - Consideration", qtdLeads: 1450, precoLead: 7.8, qtdQual: 780, precoQual: 14.5, qtdDesq: 110, precoDesq: 102.7 },
  { nome: "Conjunto C - Conversion", qtdLeads: 760, precoLead: 12.1, qtdQual: 510, precoQual: 18.0, qtdDesq: 45, precoDesq: 204.0 },
];

const CUSTO_ANUNCIOS = [
  { nome: "Ad #1 - Banner Hero", qtdLeads: 540, precoLead: 10.2, qtdQual: 290, precoQual: 19.0, qtdDesq: 38, precoDesq: 144.7 },
  { nome: "Ad #2 - Video 30s", qtdLeads: 820, precoLead: 7.5, qtdQual: 450, precoQual: 13.7, qtdDesq: 72, precoDesq: 85.4 },
  { nome: "Ad #3 - Carousel", qtdLeads: 390, precoLead: 13.8, qtdQual: 180, precoQual: 30.0, qtdDesq: 55, precoDesq: 98.2 },
  { nome: "Ad #4 - Story CTA", qtdLeads: 1100, precoLead: 6.2, qtdQual: 620, precoQual: 11.0, qtdDesq: 90, precoDesq: 75.6 },
];

const CUSTO_CLASSIFICACAO = [
  { periodo: "Jan", mql1: 120, precoMql1: 8.3, mql2: 85, precoMql2: 11.8, mql3: 42, precoMql3: 23.8 },
  { periodo: "Fev", mql1: 155, precoMql1: 7.4, mql2: 110, precoMql2: 10.5, mql3: 55, precoMql3: 20.9 },
  { periodo: "Mar", mql1: 140, precoMql1: 8.1, mql2: 98, precoMql2: 11.6, mql3: 48, precoMql3: 23.6 },
  { periodo: "Abr", mql1: 195, precoMql1: 6.9, mql2: 132, precoMql2: 10.2, mql3: 68, precoMql3: 19.8 },
  { periodo: "Mai", mql1: 180, precoMql1: 7.4, mql2: 120, precoMql2: 11.1, mql3: 60, precoMql3: 22.2 },
  { periodo: "Jun", mql1: 230, precoMql1: 6.3, mql2: 155, precoMql2: 9.3, mql3: 78, precoMql3: 18.5 },
];

const TICKET_CLOSER = [
  { periodo: "Jan", closer: "Carlos Silva", ticket: 4250.0 },
  { periodo: "Jan", closer: "Ana Costa", ticket: 3890.0 },
  { periodo: "Fev", closer: "Carlos Silva", ticket: 4580.0 },
  { periodo: "Fev", closer: "Ana Costa", ticket: 4120.0 },
  { periodo: "Mar", closer: "Carlos Silva", ticket: 4100.0 },
  { periodo: "Mar", closer: "Ana Costa", ticket: 3950.0 },
  { periodo: "Abr", closer: "Carlos Silva", ticket: 5200.0 },
  { periodo: "Abr", closer: "Ana Costa", ticket: 4680.0 },
  { periodo: "Mai", closer: "Carlos Silva", ticket: 4850.0 },
  { periodo: "Mai", closer: "Ana Costa", ticket: 4320.0 },
  { periodo: "Jun", closer: "Carlos Silva", ticket: 5500.0 },
  { periodo: "Jun", closer: "Ana Costa", ticket: 4950.0 },
];

const CUSTO_STATUS = [
  { periodo: "Jan", qtdNoshow: 28, custoNoshow: 35.7, qtdRR: 45, custoRR: 22.2, qtdRA: 62, custoRA: 16.1, qtdWon: 38, custoWon: 26.3 },
  { periodo: "Fev", qtdNoshow: 35, custoNoshow: 32.9, qtdRR: 58, custoRR: 19.8, qtdRA: 78, custoRA: 14.7, qtdWon: 48, custoWon: 24.0 },
  { periodo: "Mar", qtdNoshow: 30, custoNoshow: 38.0, qtdRR: 52, custoRR: 21.9, qtdRA: 70, custoRA: 16.3, qtdWon: 42, custoWon: 27.1 },
  { periodo: "Abr", qtdNoshow: 42, custoNoshow: 30.5, qtdRR: 68, custoRR: 18.8, qtdRA: 95, custoRA: 13.5, qtdWon: 58, custoWon: 22.1 },
  { periodo: "Mai", qtdNoshow: 38, custoNoshow: 33.9, qtdRR: 62, custoRR: 20.8, qtdRA: 85, custoRA: 15.2, qtdWon: 52, custoWon: 24.8 },
  { periodo: "Jun", qtdNoshow: 48, custoNoshow: 28.8, qtdRR: 78, custoRR: 17.7, qtdRA: 110, custoRA: 12.5, qtdWon: 65, custoWon: 21.2 },
];

const AGRUPAMENTO_DATA: Record<string, typeof CUSTO_CAMPANHA> = {
  campanha: CUSTO_CAMPANHA,
  conjunto: CUSTO_CONJUNTO,
  anuncios: CUSTO_ANUNCIOS,
};

const AGRUPAMENTO_LABELS: Record<string, string> = {
  campanha: "Campanha",
  conjunto: "Conjunto de Anúncios",
  anuncios: "Anúncio",
};

/* ── Helpers ── */

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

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

/* ── Component ── */

const AnalyticsCustos = () => {
  const [agrupamento, setAgrupamento] = useState("campanha");

  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["custo-periodo"]} className="space-y-3">
        {/* 1. Custo por Período */}
        <AccordionItem value="custo-periodo" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Custo por Período" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "Qtd Leads", "Preço/Lead", "Qtd Qualificadas", "Preço/Qualificadas", "Qtd Desqualificadas", "Preço/Desqualificadas"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CUSTO_PERIODO.map((r) => (
                    <TableRow key={r.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{r.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdLeads}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoLead)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdQual}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoQual)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdDesq}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{fmt(r.precoDesq)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 2. Custo por Campanha */}
        <AccordionItem value="custo-campanha" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Custo por Campanha" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="mb-4">
              <Select value={agrupamento} onValueChange={setAgrupamento}>
                <SelectTrigger className="w-[240px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="campanha">Campanha</SelectItem>
                  <SelectItem value="conjunto">Conjunto de Anúncios</SelectItem>
                  <SelectItem value="anuncios">Anúncios</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {[AGRUPAMENTO_LABELS[agrupamento], "Qtd Leads", "Preço/Lead", "Qtd Qualificadas", "Preço/Qualificadas", "Qtd Desqualificadas", "Preço/Desqualificadas"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[200px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {AGRUPAMENTO_DATA[agrupamento].map((r) => (
                    <TableRow key={r.nome} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{r.nome}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdLeads}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoLead)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdQual}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoQual)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdDesq}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{fmt(r.precoDesq)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 3. Custo por Classificação */}
        <AccordionItem value="custo-classificacao" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Custo por Classificação" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "MQL1", "Preço/MQL1", "MQL2", "Preço/MQL2", "MQL3", "Preço/MQL3"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CUSTO_CLASSIFICACAO.map((r) => (
                    <TableRow key={r.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{r.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.mql1}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoMql1)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.mql2}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoMql2)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.mql3}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.precoMql3)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 4. Ticket Médio por Closer */}
        <AccordionItem value="ticket-closer" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Ticket Médio por Closer" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "Closer", "Ticket Médio"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${i === 0 ? "w-[120px]" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TICKET_CLOSER.map((r, idx) => (
                    <TableRow key={idx} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground">{r.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.closer}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.ticket)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* 5. Custo por No-show, RR, RA, WON */}
        <AccordionItem value="custo-status" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Custo por No-show, RR, RA, WON" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6">
            <div className="rounded-md border border-border/30 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/30 hover:bg-transparent">
                    {["Período", "Qtd No-show", "Custo/No-show", "Qtd RR", "Custo/RR", "Qtd RA", "Custo/RA", "Qtd WON", "Custo/WON"].map((col, i) => (
                      <TableHead key={col} className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold whitespace-nowrap ${i === 0 ? "w-[100px] sticky left-0 bg-card z-10" : ""}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CUSTO_STATUS.map((r) => (
                    <TableRow key={r.periodo} className="border-b border-border/30 hover:bg-muted/10">
                      <TableCell className="text-xs py-3 font-medium text-foreground sticky left-0 bg-card z-10">{r.periodo}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdNoshow}</TableCell>
                      <TableCell className="text-xs py-3 text-destructive font-bold">{fmt(r.custoNoshow)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdRR}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.custoRR)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdRA}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.custoRA)}</TableCell>
                      <TableCell className="text-xs py-3 text-muted-foreground">{r.qtdWon}</TableCell>
                      <TableCell className="text-xs py-3 text-primary font-bold">{fmt(r.custoWon)}</TableCell>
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

export default AnalyticsCustos;
