import { useState } from "react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Search, MessageCircle, Calendar, ExternalLink, UserCircle } from "lucide-react";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useLeadsList, type Lead } from "@/hooks/useLeadsList";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

function getClassificacao(lead: Lead): { label: string; variant: "default" | "secondary" | "destructive" | "outline" } {
  const fat = lead.faturamento;
  const highFats = ["50 A 100MIL", "100 A 250 MIL", "250 A 500 MIL", "500 MIL A 1 MILHAO", "1 A 5 MILHOES", "5 A 25 MILHOES", "25 A 50 MILHOES", "+50 MILHOES"];
  if (fat && highFats.includes(fat)) return { label: "MQL1", variant: "default" };
  if (lead.possui100k && lead.step_submitted === 2) return { label: "MQL2", variant: "secondary" };
  if (lead.possui100k && lead.step_submitted === 3) return { label: "MQL3", variant: "secondary" };
  return { label: "Descarte", variant: "destructive" };
}

function LeadCard({ lead, onDetail }: { lead: Lead; onDetail: (l: Lead) => void }) {
  const classif = getClassificacao(lead);
  const whatsappUrl = lead.telefone ? `https://wa.me/55${lead.telefone.replace(/\D/g, "")}` : null;
  const nutshellUrl = lead.nutshell_lead_id ? `https://app.nutshell.com/lead/id/${lead.nutshell_lead_id}` : null;

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => onDetail(lead)}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm truncate">{lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`}</p>
            <p className="text-xs text-muted-foreground truncate">{lead.empresa ?? "—"}</p>
          </div>
          <Badge variant={classif.variant} className="shrink-0 ml-2 text-xs">{classif.label}</Badge>
        </div>
        <Separator />
        <div className="text-xs text-muted-foreground space-y-1">
          <p>{lead.email ?? "—"}</p>
          <p>{lead.telefone ?? "—"}</p>
          <p className="text-xs">{format(new Date(lead.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {whatsappUrl && (
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={(e) => { e.stopPropagation(); window.open(whatsappUrl, "_blank"); }}>
              <MessageCircle className="h-3.5 w-3.5 text-primary" />
            </Button>
          )}
          {nutshellUrl && (
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={(e) => { e.stopPropagation(); window.open(nutshellUrl, "_blank"); }}>
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function LeadDetailModal({ lead, open, onClose }: { lead: Lead | null; open: boolean; onClose: () => void }) {
  if (!lead) return null;
  const classif = getClassificacao(lead);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes do Lead
            <Badge variant={classif.variant}>{classif.label}</Badge>
          </DialogTitle>
          <DialogDescription>Informações completas do lead.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><p className="text-muted-foreground text-xs">Nome</p><p className="font-medium">{lead.nome ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Empresa</p><p className="font-medium">{lead.empresa ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Email</p><p className="font-medium">{lead.email ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Telefone</p><p className="font-medium">{lead.telefone ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Faturamento</p><p className="font-medium">{lead.faturamento ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Campanha</p><p className="font-medium">{lead.campaign ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Source</p><p className="font-medium">{lead.source ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">SDR</p><p className="font-medium">{lead.sdr_name ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Criado em</p><p className="font-medium">{format(new Date(lead.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p></div>
          <div><p className="text-muted-foreground text-xs">Lead #</p><p className="font-medium">{lead.lead_number ?? "—"}</p></div>
        </div>
        <div className="flex gap-2 pt-2">
          {lead.telefone && (
            <Button size="sm" variant="outline" onClick={() => window.open(`https://wa.me/55${lead.telefone!.replace(/\D/g, "")}`, "_blank")}>
              <MessageCircle className="h-4 w-4 mr-1" /> WhatsApp
            </Button>
          )}
          {lead.nutshell_lead_id && (
            <Button size="sm" variant="outline" onClick={() => window.open(`https://app.nutshell.com/lead/id/${lead.nutshell_lead_id}`, "_blank")}>
              <ExternalLink className="h-4 w-4 mr-1" /> Nutshell
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Leads() {
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [campaignFilter, setCampaignFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("desc");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const { data: leads, isLoading } = useLeadsList(startDate, endDate, undefined, campaignFilter || undefined);

  const filtered = (leads ?? []).filter(l => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (l.nome?.toLowerCase().includes(term)) || (l.empresa?.toLowerCase().includes(term)) || (l.email?.toLowerCase().includes(term));
  });

  const sorted = [...filtered].sort((a, b) => {
    const da = new Date(a.created_at).getTime();
    const db = new Date(b.created_at).getTime();
    return sortBy === "asc" ? da - db : db - da;
  });

  return (
    <div className="flex flex-col h-full min-h-0 max-w-7xl mx-auto w-full">
      {/* Fixed header */}
      <div className="shrink-0 bg-background pb-4 space-y-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="text-sm text-muted-foreground">Visualize e gerencie os leads do pipeline</p>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data início</label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-36" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data fim</label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-36" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Buscar</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Nome, empresa..." className="pl-9 w-48" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Ordenar</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Mais recente</SelectItem>
                    <SelectItem value="asc">Mais antigo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 min-h-0 overflow-y-auto pt-4">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <UserCircle className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Nenhum lead encontrado no período selecionado.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map(l => <LeadCard key={l.id} lead={l} onDetail={setSelectedLead} />)}
          </div>
        )}
      </div>

      <LeadDetailModal lead={selectedLead} open={!!selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
