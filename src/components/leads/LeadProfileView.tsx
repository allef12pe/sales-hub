import { useRef, useState, useEffect } from "react";
import { ArrowLeft, MessageCircle, ExternalLink, CalendarPlus, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { useLeadDetail } from "@/hooks/useLeadDetail";
import { useLeadStatuses } from "@/hooks/useLeadStatuses";
import { useReunioesDoLead } from "@/hooks/useReunioesDoLead";
import { ReuniaoCard } from "@/components/reunioes/ReuniaoCard";
import type { PaginatedReuniao } from "@/hooks/useReunioesPaginated";

interface Props {
  leadId: number;
  onBack: () => void;
}

function CollapsibleSection({ title, defaultOpen = true, children, badge }: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full py-2 px-1 hover:bg-accent/50 rounded-md transition-colors text-sm font-semibold text-foreground">
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {title}
        {badge}
      </CollapsibleTrigger>
      <CollapsibleContent className="pl-1 pb-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function ActionButtons({ lead }: { lead: { telefone?: string | null; nutshell_lead_id?: number | null } }) {
  const whatsappUrl = lead.telefone
    ? `https://wa.me/55${lead.telefone.replace(/\D/g, "")}`
    : null;
  const nutshellUrl = lead.nutshell_lead_id
    ? `https://app.nutshell.com/lead/id/${lead.nutshell_lead_id}`
    : null;

  return (
    <div className="flex items-center gap-2">
      {whatsappUrl && (
        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => window.open(whatsappUrl, "_blank")}>
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
        </Button>
      )}
      {nutshellUrl && (
        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => window.open(nutshellUrl, "_blank")}>
          <ExternalLink className="h-3.5 w-3.5 text-orange-500" /> Nutshell
        </Button>
      )}
      <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" disabled>
        <CalendarPlus className="h-3.5 w-3.5" /> Agendar Reunião
      </Button>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-sm font-medium">{value ?? "—"}</p>
    </div>
  );
}

export function LeadProfileView({ leadId, onBack }: Props) {
  const { data: lead, isLoading } = useLeadDetail(leadId);
  const { data: statuses } = useLeadStatuses();
  const { data: reunioes, isLoading: loadingReunioes } = useReunioesDoLead(leadId);

  const topRef = useRef<HTMLDivElement>(null);
  const [showStickyHeader, setShowStickyHeader] = useState(false);

  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyHeader(!entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lead]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-muted-foreground">Lead não encontrado.</p>
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>
      </div>
    );
  }

  // Calculate lead value from most recent interest
  const leadValor = lead.interesses?.length
    ? lead.interesses[0].valor_base
    : null;

  const valorFormatted = leadValor != null
    ? `R$ ${Number(leadValor).toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`
    : "R$ 0";

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto">
      {/* Sticky header — appears when top block scrolls out */}
      {showStickyHeader && (
        <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-4 py-2 flex items-center gap-4">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <span className="font-semibold text-sm truncate">{lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`}</span>
            <Badge variant="secondary" className="text-xs shrink-0">{valorFormatted}</Badge>
            {lead.assignee_nome && (
              <span className="text-xs text-muted-foreground truncate">→ {lead.assignee_nome}</span>
            )}
          </div>
          <ActionButtons lead={lead} />
        </div>
      )}

      {/* Top summary block */}
      <div ref={topRef} className="shrink-0 px-4 pt-4 pb-3 space-y-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold truncate">{lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`}</h1>
              <Badge variant="secondary" className="text-xs">{valorFormatted}</Badge>
            </div>
            {lead.lead_number && (
              <span className="text-xs text-muted-foreground font-mono">#{lead.lead_number}</span>
            )}
          </div>
          <ActionButtons lead={lead} />
        </div>

        {/* Meta row: Assignee, Status, Tags, Creator, Created */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div>
            <span className="text-muted-foreground text-xs">Responsável</span>
            <p className="font-medium">{lead.assignee_nome ?? lead.sdr_nome ?? "—"}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Status</span>
            <p>
              <Badge variant="outline" className="text-xs">
                {lead.status_nome ?? "Sem status"}
              </Badge>
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Criado por</span>
            <p className="font-medium">{lead.creator_nome ?? "—"}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Criado em</span>
            <p className="font-medium">
              {format(new Date(lead.created_at), "dd 'de' MMM, yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>

        {/* Tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {lead.tags?.map((t, i) => (
            <Badge key={i} variant="secondary" className="text-[10px]">{t.tag}</Badge>
          ))}
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full" disabled title="Adicionar tag">
            <Plus className="h-3 w-3" />
          </Button>
        </div>

        {/* Stage progress bar */}
        {statuses && statuses.length > 0 && (
          <div className="flex items-center gap-1">
            {statuses.map((s) => {
              const isActive = lead.status_id === s.id;
              const isPast = lead.status_id != null && s.ordem <= (statuses.find(x => x.id === lead.status_id)?.ordem ?? 0);
              return (
                <div
                  key={s.id}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    isActive ? "bg-primary" : isPast ? "bg-primary/40" : "bg-muted"
                  }`}
                  title={s.status}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Main grid: left (3) + right (1) */}
      <div className="flex-1 min-h-0 grid grid-cols-4 gap-0">
        {/* Left column */}
        <div className="col-span-3 overflow-y-auto border-r border-border p-4 space-y-2">
          {/* Tarefas da Etapa */}
          <CollapsibleSection title="Tarefas da Etapa">
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — tarefas serão implementadas aqui.
            </div>
          </CollapsibleSection>

          <Separator />

          {/* Atividades (Reuniões) */}
          <CollapsibleSection
            title="Atividades"
            badge={reunioes?.length ? (
              <Badge variant="secondary" className="text-[10px] ml-1">{reunioes.length}</Badge>
            ) : undefined}
          >
            {loadingReunioes ? (
              <div className="space-y-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : reunioes?.length ? (
              <div className="space-y-2">
                {reunioes.map((r) => (
                  <ReuniaoCard
                    key={r.id}
                    reuniao={{ ...r, total_count: 0 } as PaginatedReuniao}
                    onDetail={() => {}}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center italic">
                Nenhuma reunião vinculada a este lead.
              </p>
            )}
          </CollapsibleSection>

          <Separator />

          {/* Qualificação */}
          <CollapsibleSection title="Qualificação">
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — qualificação será implementada aqui.
            </div>
          </CollapsibleSection>

          <Separator />

          {/* Linha do Tempo */}
          <CollapsibleSection title="Linha do Tempo" defaultOpen={false}>
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — eventos serão exibidos aqui.
            </div>
          </CollapsibleSection>
        </div>

        {/* Right column */}
        <div className="col-span-1 overflow-y-auto p-4 space-y-2">
          {/* Contato */}
          <CollapsibleSection title="Contato">
            <div className="space-y-3 pt-1">
              <InfoField label="Empresa" value={lead.empresa} />
              <InfoField label="Email" value={lead.email} />
              <div>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Telefone</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{lead.telefone ?? "—"}</p>
                  {lead.telefone && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => window.open(`https://wa.me/55${lead.telefone!.replace(/\D/g, "")}`, "_blank")}
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-green-600" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CollapsibleSection>

          <Separator />

          {/* Interesses */}
          <CollapsibleSection
            title="Interesses"
            badge={lead.interesses?.length ? (
              <Badge variant="secondary" className="text-[10px] ml-1">{lead.interesses.length}</Badge>
            ) : undefined}
          >
            {lead.interesses?.length ? (
              <div className="space-y-2 pt-1">
                {lead.interesses.map((int, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium">{int.produto_nome ?? "Produto"}</p>
                      <p className="text-xs text-muted-foreground uppercase">{int.etapa}</p>
                    </div>
                    {int.valor_base != null && (
                      <span className="text-xs font-mono text-muted-foreground">
                        R$ {Number(int.valor_base).toLocaleString("pt-BR")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">Nenhum interesse registrado.</p>
            )}
          </CollapsibleSection>

          <Separator />

          {/* Origem */}
          <CollapsibleSection title="Origem">
            <div className="space-y-3 pt-1">
              <InfoField label="Source" value={lead.source ?? lead.source_tag} />
              <InfoField label="Campanha" value={lead.campaign} />
            </div>
          </CollapsibleSection>

          <Separator />

          {/* Perfil */}
          <CollapsibleSection title="Perfil">
            <div className="space-y-3 pt-1">
              <InfoField label="Faturamento" value={lead.faturamento} />
              <div>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Possui 100k?</p>
                <p className="text-sm font-medium">{lead.possui100k ? "Sim" : lead.possui100k === false ? "Não" : "—"}</p>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      </div>
    </div>
  );
}
