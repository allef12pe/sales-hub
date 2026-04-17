import { useRef, useState, useEffect } from "react";
import { ArrowLeft, MessageCircle, ExternalLink, CalendarPlus, ChevronDown, ChevronRight, Plus, X, Check, ChevronsUpDown } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { PermissionButton } from "@/components/ui/PermissionButton";
import { useLeadDetail } from "@/hooks/useLeadDetail";
import { useLeadStatuses } from "@/hooks/useLeadStatuses";
import { useReunioesDoLead } from "@/hooks/useReunioesDoLead";
import { useAllUsuarios } from "@/hooks/useAllUsuarios";
import { useAllTags, useAddLeadTag, useRemoveLeadTag } from "@/hooks/useLeadTags";
import { useUpdateLeadAssignee, useUpdateLeadStatus, useUpdateLeadEtapa } from "@/hooks/useLeadMutations";
import { usePermissoes } from "@/hooks/usePermissoes";
import { ReuniaoCard } from "@/components/reunioes/ReuniaoCard";
import CriarReuniaoModal from "@/components/reunioes/CriarReuniaoModal";
import type { PaginatedReuniao } from "@/hooks/useReunioesPaginated";
import { useQueryClient } from "@tanstack/react-query";
import { useLeadEtapas } from "@/hooks/useLeadEtapas";
import { getRequiredStatusFields, getMissingRequiredFields } from "@/lib/statusValidation";
import { MissingFieldsModal } from "@/components/shared/MissingFieldsModal";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

function InfoField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-sm font-medium">{value ?? "—"}</p>
    </div>
  );
}

function TagManager({ leadId, tags }: { leadId: number; tags: { tag: string }[] }) {
  const { data: allTags } = useAllTags();
  const addTag = useAddLeadTag(leadId);
  const removeTag = useRemoveLeadTag(leadId);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const existingSet = new Set(tags.map(t => t.tag));
  const filtered = (allTags || []).filter(t => !existingSet.has(t) && t.toLowerCase().includes(search.toLowerCase()));
  const showCreate = search.trim() && !existingSet.has(search.trim()) && !filtered.includes(search.trim());

  const handleAdd = (tag: string) => {
    addTag.mutate(tag);
    setSearch("");
    setOpen(false);
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {tags.map((t, i) => (
        <Badge key={i} variant="secondary" className="text-[10px] gap-1 pr-1">
          {t.tag}
          <button
            className="ml-0.5 hover:text-destructive transition-colors"
            onClick={() => removeTag.mutate(t.tag)}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </Badge>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className="h-6 gap-1 px-1.5 text-xs text-muted-foreground" title="Adicionar tag">
            <Plus className="h-3 w-3" />
            {tags.length === 0 && "Adicionar tag"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar ou criar tag..." value={search} onValueChange={setSearch} />
            <CommandList>
              <CommandEmpty>
                {showCreate ? null : "Nenhuma tag encontrada."}
              </CommandEmpty>
              <CommandGroup>
                {filtered.map(t => (
                  <CommandItem key={t} onSelect={() => handleAdd(t)}>
                    {t}
                  </CommandItem>
                ))}
                {showCreate && (
                  <CommandItem onSelect={() => handleAdd(search.trim())} className="text-primary">
                    <Plus className="h-3 w-3 mr-1" /> Criar "{search.trim()}"
                  </CommandItem>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/* Chevron step component */
function ChevronSteps({
  etapas,
  currentEtapaId,
  onClickEtapa,
}: {
  etapas: { id: number; nome: string; ordem: number }[];
  currentEtapaId: number | null;
  onClickEtapa: (etapa: { id: number; nome: string }) => void;
}) {
  const currentOrdem = etapas.find(s => s.id === currentEtapaId)?.ordem ?? -1;

  return (
    <div className="flex items-stretch w-full">
      {etapas.map((s, i) => {
        const isActive = s.id === currentEtapaId;
        const isPast = currentEtapaId != null && s.ordem < currentOrdem;
        const isFirst = i === 0;
        const isLast = i === etapas.length - 1;

        let bg = "bg-muted text-muted-foreground";
        if (isActive) bg = "bg-primary text-primary-foreground";
        else if (isPast) bg = "bg-primary/30 text-primary-foreground/70";

        const clipPath = isFirst
          ? "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)"
          : isLast
            ? "polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)"
            : "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)";

        return (
          <div
            key={s.id}
            className="flex-1 relative flex items-center cursor-pointer"
            style={{ minWidth: 0, marginLeft: i === 0 ? 0 : -6 }}
            onClick={() => onClickEtapa(s)}
          >
            <div
              className={`${bg} h-8 w-full flex items-center justify-center text-[10px] font-medium truncate px-4 transition-colors`}
              style={{ clipPath }}
              title={s.nome}
            >
              {s.nome}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LeadProfileView({ leadId, onBack }: Props) {
  const { data: lead, isLoading } = useLeadDetail(leadId);

  const { data: statuses } = useLeadStatuses();
  const { data: etapas } = useLeadEtapas();
  const { data: reunioes, isLoading: loadingReunioes } = useReunioesDoLead(leadId);
  const { data: usuarios } = useAllUsuarios();
  const updateAssignee = useUpdateLeadAssignee(leadId);
  const updateStatus = useUpdateLeadStatus(leadId);
  const updateEtapa = useUpdateLeadEtapa(leadId);
  const { canCreateMeetings } = usePermissoes();
  const queryClient = useQueryClient();

  const [showReuniaoModal, setShowReuniaoModal] = useState(false);
  const [confirmEtapa, setConfirmEtapa] = useState<{ id: number; nome: string } | null>(null);
  const [missingFields, setMissingFields] = useState<{ statusId: number; statusLabel: string } | null>(null);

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

  const leadValor = lead.interesses?.length ? lead.interesses[0].valor_base : null;
  const valorFormatted = leadValor != null
    ? `R$ ${Number(leadValor).toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`
    : "R$ 0";

  const preSelectedLead = {
    id: lead.id,
    nome: lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`,
    empresa: lead.empresa,
    lead_number: lead.lead_number ?? 0,
  };

  const ActionButtons = () => {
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
        <PermissionButton
          allowed={canCreateMeetings}
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 text-xs"
          onClick={() => setShowReuniaoModal(true)}
        >
          <CalendarPlus className="h-3.5 w-3.5" /> Agendar Reunião
        </PermissionButton>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto">
      {/* Sticky header */}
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
          <ActionButtons />
        </div>
      )}

      {/* Top summary block */}
      <div ref={topRef} className="shrink-0 px-4 pt-4 pb-3 space-y-3 border-b border-border">
        {/* Row 1: Back + Name + Value + Assignee Select + Status Select */}
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-baseline gap-2 min-w-0">
            {lead.lead_number && (
              <span className="text-sm text-muted-foreground font-mono shrink-0">#{lead.lead_number}</span>
            )}
            <h1 className="text-xl font-bold truncate">{lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`}</h1>
          </div>
          <Badge variant="secondary" className="text-xs shrink-0">{valorFormatted}</Badge>

          {/* Assignee Select */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-xs text-muted-foreground">Responsável:</span>
            <Select
              value={lead.assignee_id?.toString() ?? ""}
              onValueChange={(v) => updateAssignee.mutate(Number(v))}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue placeholder="Selecionar..." />
              </SelectTrigger>
              <SelectContent>
                {(usuarios || []).map((u) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Select */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Status:</span>
            <Select
              value={lead.status_id?.toString() ?? ""}
              onValueChange={async (v) => {
                const nextStatusId = Number(v);
                const campos = await getRequiredStatusFields("lead", leadId, nextStatusId);
                const missing = getMissingRequiredFields(campos);
                if (missing.length > 0) {
                  const targetLabel = (statuses ?? []).find((s) => s.id === nextStatusId)?.status ?? "";
                  setMissingFields({ statusId: nextStatusId, statusLabel: targetLabel });
                  return;
                }
                updateStatus.mutate(nextStatusId);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue placeholder="Sem status" />
              </SelectTrigger>
              <SelectContent>
                {(statuses || []).map((s) => (
                  <SelectItem key={s.id} value={s.id.toString()}>
                    {s.status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Row 2: Tags */}
        <TagManager leadId={leadId} tags={lead.tags || []} />

        {/* Row 3: Criado por / Criado em */}
        <div className="flex items-center gap-x-6 gap-y-1 text-sm flex-wrap">
          <div>
            <span className="text-muted-foreground text-xs">Criado por</span>
            <p className="font-medium text-sm">{lead.creator_nome ?? "—"}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Criado em</span>
            <p className="font-medium text-sm">
              {format(new Date(lead.created_at), "dd 'de' MMM, yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>

        {/* Row 4: Chevron stage progress */}
        {etapas && etapas.length > 0 && (
          <ChevronSteps
            etapas={etapas}
            currentEtapaId={lead.etapa_id}
            onClickEtapa={(etapa) => {
              if (etapa.id !== lead.etapa_id) {
                setConfirmEtapa(etapa);
              }
            }}
          />
        )}

        {/* Row 5: Action buttons */}
        <ActionButtons />
      </div>

      {/* Main grid: left (3) + right (1) */}
      <div className="flex-1 min-h-0 grid grid-cols-4 gap-0">
        {/* Left column */}
        <div className="col-span-3 overflow-y-auto border-r border-border p-4 space-y-2">
          <CollapsibleSection title="Tarefas da Etapa">
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — tarefas serão implementadas aqui.
            </div>
          </CollapsibleSection>

          <Separator />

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

          <CollapsibleSection title="Qualificação">
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — qualificação será implementada aqui.
            </div>
          </CollapsibleSection>

          <Separator />

          <CollapsibleSection title="Linha do Tempo" defaultOpen={false}>
            <div className="text-sm text-muted-foreground py-4 text-center italic">
              Em breve — eventos serão exibidos aqui.
            </div>
          </CollapsibleSection>
        </div>

        {/* Right column */}
        <div className="col-span-1 overflow-y-auto p-4 space-y-2">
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

          <CollapsibleSection title="Origem">
            <div className="space-y-3 pt-1">
              <InfoField label="Source" value={lead.source ?? lead.source_tag} />
              <InfoField label="Campanha" value={lead.campaign} />
            </div>
          </CollapsibleSection>

          <Separator />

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

      {/* Modal de reunião */}
      <CriarReuniaoModal
        open={showReuniaoModal}
        onClose={() => setShowReuniaoModal(false)}
        onCreated={() => {
          setShowReuniaoModal(false);
          queryClient.invalidateQueries({ queryKey: ["reunioes-do-lead", leadId] });
        }}
        preSelectedLead={preSelectedLead}
      />

      {/* Modal de confirmação de etapa */}
      <AlertDialog open={!!confirmEtapa} onOpenChange={(open) => !open && setConfirmEtapa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alterar etapa</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja mover este lead para a etapa <strong>{confirmEtapa?.nome}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmEtapa) {
                  updateEtapa.mutate(confirmEtapa.id);
                  setConfirmEtapa(null);
                }
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de campos obrigatórios pendentes */}
      {missingFields && (
        <MissingFieldsModal
          open={!!missingFields}
          onOpenChange={(o) => !o && setMissingFields(null)}
          entidadeTipo="lead"
          entityId={leadId}
          statusId={missingFields.statusId}
          statusLabel={missingFields.statusLabel}
          onComplete={() => updateStatus.mutate(missingFields.statusId)}
        />
      )}
    </div>
  );
}
