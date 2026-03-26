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

const SOURCES = ["Inbound LinkedIn", "Outbound Email", "Paid Search (Google)", "Partner Referrals"];

const NOVOS_LEADS_PERIODO = [
  { source: "Inbound LinkedIn", jan: 320, fev: 410, mar: 385, abr: 520, mai: 490, jun: 610 },
  { source: "Outbound Email", jan: 180, fev: 220, mar: 195, abr: 310, mai: 280, jun: 340 },
  { source: "Paid Search (Google)", jan: 540, fev: 620, mar: 710, abr: 680, mai: 750, jun: 830 },
  { source: "Partner Referrals", jan: 90, fev: 110, mar: 130, abr: 150, mai: 140, jun: 160 },
];

const NOVOS_LEADS_MQL = [
  { source: "Inbound LinkedIn", mql1: 1240, mql2: 890, mql3: 420 },
  { source: "Outbound Email", mql1: 680, mql2: 510, mql3: 230 },
  { source: "Paid Search (Google)", mql1: 2100, mql2: 1450, mql3: 680 },
  { source: "Partner Referrals", mql1: 340, mql2: 280, mql3: 150 },
];

const NOVOS_LEADS_DESQ = [
  { source: "Inbound LinkedIn", disneylead: 210, desqualificado: 85, taxa: "12.4%" },
  { source: "Outbound Email", disneylead: 140, desqualificado: 120, taxa: "18.1%" },
  { source: "Paid Search (Google)", disneylead: 380, desqualificado: 195, taxa: "9.8%" },
  { source: "Partner Referrals", disneylead: 75, desqualificado: 30, taxa: "7.2%" },
];

const BANT_PERIODO = [
  { source: "Inbound LinkedIn", q1: "72%", q2: "68%", q3: "75%", q4: "71%" },
  { source: "Outbound Email", q1: "58%", q2: "62%", q3: "55%", q4: "60%" },
  { source: "Paid Search (Google)", q1: "65%", q2: "70%", q3: "68%", q4: "73%" },
  { source: "Partner Referrals", q1: "80%", q2: "78%", q3: "82%", q4: "85%" },
];

const BANT_MQL = [
  { source: "Inbound LinkedIn", mql1: "68%", mql2: "74%", mql3: "81%" },
  { source: "Outbound Email", mql1: "52%", mql2: "58%", mql3: "65%" },
  { source: "Paid Search (Google)", mql1: "61%", mql2: "67%", mql3: "72%" },
  { source: "Partner Referrals", mql1: "75%", mql2: "80%", mql3: "88%" },
];

const BANT_DATA = [
  { source: "Inbound LinkedIn", jan: "70%", fev: "72%", mar: "68%", abr: "75%" },
  { source: "Outbound Email", jan: "55%", fev: "58%", mar: "60%", abr: "62%" },
  { source: "Paid Search (Google)", jan: "64%", fev: "67%", mar: "70%", abr: "69%" },
  { source: "Partner Referrals", jan: "78%", fev: "80%", mar: "82%", abr: "84%" },
];

const TAXAS = [
  { source: "Inbound LinkedIn", mql1: "32%", mql2: "28%", mql3: "22%", descarte: "12%", success: "18.4%" },
  { source: "Outbound Email", mql1: "24%", mql2: "20%", mql3: "15%", descarte: "22%", success: "11.2%" },
  { source: "Paid Search (Google)", mql1: "38%", mql2: "34%", mql3: "28%", descarte: "8%", success: "24.1%" },
  { source: "Partner Referrals", mql1: "45%", mql2: "40%", mql3: "35%", descarte: "5%", success: "32.8%" },
];

const RECEITA = [
  { source: "Inbound LinkedIn", q1: "R$ 42k", q2: "R$ 48k", q3: "R$ 45k", q4: "R$ 52k", media: "R$ 46.8k" },
  { source: "Outbound Email", q1: "R$ 28k", q2: "R$ 32k", q3: "R$ 30k", q4: "R$ 35k", media: "R$ 31.3k" },
  { source: "Paid Search (Google)", q1: "R$ 55k", q2: "R$ 62k", q3: "R$ 58k", q4: "R$ 68k", media: "R$ 60.8k" },
  { source: "Partner Referrals", q1: "R$ 38k", q2: "R$ 41k", q3: "R$ 44k", q4: "R$ 50k", media: "R$ 43.3k" },
];

interface SectionHeaderProps {
  title: string;
}

const SectionHeader = ({ title }: SectionHeaderProps) => (
  <div className="flex items-center justify-between w-full">
    <div className="flex items-center gap-2">
      <ArrowLeftRight className="h-4 w-4 text-primary" />
      <span className="text-sm font-bold text-foreground">{title}</span>
    </div>
    <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/50 mr-2">
      Data Breakdown by Source
    </Badge>
  </div>
);

interface DataTableProps {
  title: string;
  columns: string[];
  rows: Record<string, string | number>[];
  highlightLast?: boolean;
}

const DataTable = ({ title, columns, rows, highlightLast = false }: DataTableProps) => (
  <div className="space-y-2">
    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">{title}</h4>
    <div className="rounded-md border border-border/30 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-border/30 hover:bg-transparent">
            {columns.map((col, i) => (
              <TableHead
                key={col}
                className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${
                  i === 0 ? "w-[200px]" : ""
                } ${highlightLast && i === columns.length - 1 ? "text-primary" : ""}`}
              >
                {col}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIdx) => {
            const values = Object.values(row);
            return (
              <TableRow key={rowIdx} className="border-b border-border/30 hover:bg-muted/10">
                {values.map((val, colIdx) => (
                  <TableCell
                    key={colIdx}
                    className={`text-xs py-3 ${
                      colIdx === 0
                        ? "font-medium text-foreground"
                        : highlightLast && colIdx === values.length - 1
                        ? "text-primary font-bold"
                        : "text-muted-foreground"
                    }`}
                  >
                    {val}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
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
          <AccordionContent className="px-6 pb-6 space-y-6">
            <DataTable
              title="Por Período"
              columns={["Source Channel", "Jan", "Fev", "Mar", "Abr", "Mai", "Jun"]}
              rows={NOVOS_LEADS_PERIODO}
              highlightLast
            />
            <DataTable
              title="Por MQL"
              columns={["Source Channel", "MQL1", "MQL2", "MQL3"]}
              rows={NOVOS_LEADS_MQL}
              highlightLast
            />
            <DataTable
              title="Por Disneylead e Desqualificado"
              columns={["Source Channel", "Disneylead", "Desqualificado", "Taxa"]}
              rows={NOVOS_LEADS_DESQ}
              highlightLast
            />
          </AccordionContent>
        </AccordionItem>

        {/* 2. Taxa de BANTs */}
        <AccordionItem value="bant" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Taxa de BANTs Qualificados e Desqualificados" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6 space-y-6">
            <DataTable
              title="Por Período"
              columns={["Source Channel", "Q1", "Q2", "Q3", "Q4"]}
              rows={BANT_PERIODO}
              highlightLast
            />
            <DataTable
              title="Por MQL"
              columns={["Source Channel", "MQL1 Conv.", "MQL2 Conv.", "MQL3 Conv."]}
              rows={BANT_MQL}
              highlightLast
            />
            <DataTable
              title="Por Data"
              columns={["Source Channel", "Jan", "Fev", "Mar", "Abr"]}
              rows={BANT_DATA}
              highlightLast
            />
          </AccordionContent>
        </AccordionItem>

        {/* 3. Taxas de Sucesso, SQL, Descarte */}
        <AccordionItem value="taxas" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Taxas de Sucesso, SQL, Descarte" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6 space-y-6">
            <DataTable
              title="Por Período"
              columns={["Source Channel", "MQL1 Conv.", "MQL2 Conv.", "MQL3 Conv.", "Descarte", "Success (XP/Black)"]}
              rows={TAXAS}
              highlightLast
            />
          </AccordionContent>
        </AccordionItem>

        {/* 4. Receita Média */}
        <AccordionItem value="receita" className="border border-border/30 rounded-lg overflow-hidden bg-card">
          <AccordionTrigger className="px-6 py-4 hover:no-underline">
            <SectionHeader title="Receita Média" />
          </AccordionTrigger>
          <AccordionContent className="px-6 pb-6 space-y-6">
            <DataTable
              title="Por Período"
              columns={["Source Channel", "Q1", "Q2", "Q3", "Q4", "Média"]}
              rows={RECEITA}
              highlightLast
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default AnalyticsLeads;
