import { BarChart3, Download, Filter, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const RESULTADO_GERAL = [
  { sdr: "Alex Thompson", newLeads: 45, tentativas: 120, semResposta: 30, lixeira: 5, repescagem: 8, vaiAgendar: 12, ra: 10, rr: 7, vaiFechar: 4, won: 2 },
  { sdr: "Sarah Miller", newLeads: 38, tentativas: 95, semResposta: 22, lixeira: 3, repescagem: 6, vaiAgendar: 15, ra: 12, rr: 9, vaiFechar: 5, won: 3 },
  { sdr: "Lucas Silva", newLeads: 52, tentativas: 140, semResposta: 35, lixeira: 7, repescagem: 10, vaiAgendar: 18, ra: 14, rr: 11, vaiFechar: 6, won: 4 },
];

const VOLUME_LEADS = [
  { sdr: "Alex Thompson", newLeads: 30, tentativas: 88, semResposta: 18, lixeira: 4, repescagem: 5, vaiAgendar: 9, ra: 7, rr: 5, vaiFechar: 3, won: 1 },
  { sdr: "Sarah Miller", newLeads: 25, tentativas: 72, semResposta: 15, lixeira: 2, repescagem: 4, vaiAgendar: 11, ra: 9, rr: 6, vaiFechar: 4, won: 2 },
  { sdr: "Lucas Silva", newLeads: 40, tentativas: 110, semResposta: 28, lixeira: 6, repescagem: 8, vaiAgendar: 14, ra: 11, rr: 8, vaiFechar: 5, won: 3 },
];

const RA_NOSHOW = [
  { sdr: "Alex Thompson", ra: 10, noShow: 3, pct: 70 },
  { sdr: "Sarah Miller", ra: 12, noShow: 3, pct: 75 },
  { sdr: "Lucas Silva", ra: 14, noShow: 3, pct: 78.6 },
];

const CONTATO_EFF = [
  { sdr: "Alex Thompson", newLeads: 45, tentativas: 120, semResposta: 30, lixeira: 5, repescagem: 8, vaiAgendar: 12 },
  { sdr: "Sarah Miller", newLeads: 38, tentativas: 95, semResposta: 22, lixeira: 3, repescagem: 6, vaiAgendar: 15 },
  { sdr: "Lucas Silva", newLeads: 52, tentativas: 140, semResposta: 35, lixeira: 7, repescagem: 10, vaiAgendar: 18 },
];

const SectionHeader = ({ icon: Icon, title }: { icon: React.ElementType; title: string }) => (
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
    </div>
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
        <Filter className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
        <Download className="h-3.5 w-3.5" />
      </Button>
    </div>
  </div>
);

const FullTable = ({ data }: { data: typeof RESULTADO_GERAL }) => (
  <Table>
    <TableHeader>
      <TableRow className="border-border/30 hover:bg-transparent">
        {["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar", "RA", "RR", "Vai Fechar", "WON"].map((h) => (
          <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
            {h}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {data.map((row) => (
        <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
          <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.newLeads}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.tentativas}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.semResposta}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.lixeira}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.repescagem}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.vaiAgendar}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.ra}</TableCell>
          <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.rr}</TableCell>
          <TableCell className="text-xs px-3 py-2">{row.vaiFechar}</TableCell>
          <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.won}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const SdrDaily = () => (
  <div className="space-y-6">
    {/* Header */}
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-lg font-semibold text-foreground tracking-tight">Daily</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Monitoramento em tempo real de conversão e eficiência.
        </p>
      </div>
      <Button variant="outline" size="sm" className="gap-2 text-xs">
        <Target className="h-3.5 w-3.5" />
        Metas
      </Button>
    </div>

    {/* Resultado Geral */}
    <Card className="border-border/30">
      <CardContent className="p-4">
        <SectionHeader icon={BarChart3} title="Resultado Geral" />
        <FullTable data={RESULTADO_GERAL} />
      </CardContent>
    </Card>

    {/* Volume de Leads */}
    <Card className="border-border/30">
      <CardContent className="p-4">
        <SectionHeader icon={BarChart3} title="Volume de Leads" />
        <FullTable data={VOLUME_LEADS} />
      </CardContent>
    </Card>

    {/* Grid 2 colunas */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* RA / No-show */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="RA / No-show" />
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                {["SDR", "RA", "No-show", "RA/No-show (%)"].map((h) => (
                  <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {RA_NOSHOW.map((row) => (
                <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
                  <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.ra}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.noShow}</TableCell>
                  <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.pct}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Contato Efficiency */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="Contato Efficiency" />
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                {["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar"].map((h) => (
                  <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {CONTATO_EFF.map((row) => (
                <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
                  <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.newLeads}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.tentativas}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.semResposta}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.lixeira}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.repescagem}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{row.vaiAgendar}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  </div>
);

export default SdrDaily;
