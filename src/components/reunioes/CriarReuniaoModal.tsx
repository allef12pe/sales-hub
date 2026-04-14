import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useAllUsuarios } from "@/hooks/useAllUsuarios";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useReuniaoAgenda, type AgendaSlot } from "@/hooks/useReuniaoAgenda";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Search, ChevronsUpDown, Loader2, Clock, CalendarDays } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export interface PreSelectedLead {
  id: number;
  nome: string;
  empresa: string | null;
  lead_number: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  preSelectedLead?: PreSelectedLead | null;
}

// Search leads hook
function useLeadSearch(search: string, analyticsId: number | null) {
  return useQuery({
    queryKey: ["lead-search", search, analyticsId],
    queryFn: async () => {
      if (!search || search.length < 2 || !analyticsId) return [];
      const { data, error } = await supabase.rpc("get_leads_paginated" as any, {
        p_usuario_id: analyticsId,
        p_limit: 10,
        p_offset: 0,
        p_search: search,
      });
      if (error) throw error;
      return (data as any[]) ?? [];
    },
    enabled: search.length >= 2 && !!analyticsId,
    staleTime: 30_000,
  });
}

// Group slots by day
function groupSlotsByDay(slots: AgendaSlot[]): Record<string, AgendaSlot[]> {
  const groups: Record<string, AgendaSlot[]> = {};
  for (const slot of slots) {
    const day = format(new Date(slot.value), "yyyy-MM-dd");
    if (!groups[day]) groups[day] = [];
    groups[day].push(slot);
  }
  return groups;
}

export default function CriarReuniaoModal({ open, onClose, onCreated, preSelectedLead }: Props) {
  const { user } = useAuth();
  const { canViewAgenda } = usePermissoes();
  const { data: usuarios, isLoading: usuariosLoading } = useAllUsuarios();

  // Lead search
  const [leadSearch, setLeadSearch] = useState("");
  const [leadOpen, setLeadOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<{ id: number; nome: string; empresa: string | null; lead_number: number } | null>(null);

  // Creator (quem está marcando)
  const [creatorId, setCreatorId] = useState<number | null>(user?.analyticsId ?? null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorSearch, setCreatorSearch] = useState("");

  // Closer (agenda de quem)
  const [closerId, setCloserId] = useState<number | null>(null);
  const [closerOpen, setCloserOpen] = useState(false);
  const [closerSearch, setCloserSearch] = useState("");

  // Date/time
  const [dateTime, setDateTime] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: leads, isLoading: leadsLoading } = useLeadSearch(leadSearch, user?.analyticsId ?? null);

  // Derive closer email from already-loaded usuarios
  const closerEmail = useMemo(() => {
    if (!closerId || !usuarios) return null;
    return usuarios.find(u => u.id === closerId)?.email || null;
  }, [closerId, usuarios]);

  const { data: agendaSlots, isLoading: agendaLoading, isError: agendaError } = useReuniaoAgenda(closerEmail);

  const isLoadingAgenda = usuariosLoading || agendaLoading;
  const isErrorAgenda = agendaError || (!!closerId && !usuariosLoading && !closerEmail);

  const groupedSlots = useMemo(() => {
    if (!agendaSlots || agendaSlots.length === 0) return {};
    return groupSlotsByDay(agendaSlots);
  }, [agendaSlots]);

  const creatorNome = usuarios?.find(u => u.id === creatorId)?.nome ?? "Selecionar";
  const closerNome = usuarios?.find(u => u.id === closerId)?.nome ?? "Selecionar";

  const filteredUsuarios = (search: string) => {
    if (!usuarios) return [];
    if (!search) return usuarios;
    return usuarios.filter(u => u.nome.toLowerCase().includes(search.toLowerCase()));
  };

  const handleSubmit = async () => {
    if (!selectedLead || !closerId || !dateTime) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("insert_reuniao_agendada" as any, {
        p_closer_id: closerId,
        p_sdr_id: creatorId ?? user?.analyticsId ?? 0,
        p_lead_id: selectedLead.id,
        p_lead_number: selectedLead.lead_number,
        p_data_inicial: dateTime,
      });
      if (error) throw error;
      toast.success("Reunião agendada com sucesso!");
      onCreated();
    } catch (e: any) {
      toast.error(e.message ?? "Erro ao agendar reunião.");
    } finally {
      setSaving(false);
    }
  };

  // Reset on open
  useEffect(() => {
    if (open) {
      setSelectedLead(preSelectedLead ?? null);
      setLeadSearch("");
      setCloserId(null);
      setCreatorId(user?.analyticsId ?? null);
      setDateTime("");
    }
  }, [open, user?.analyticsId, preSelectedLead]);

  const isLeadLocked = !!preSelectedLead;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Reunião</DialogTitle>
          <DialogDescription>Preencha os dados para agendar uma nova reunião.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Quem está marcando */}
          {canViewAgenda && (
            <div className="space-y-1.5">
              <Label>Quem está marcando</Label>
              <Popover open={creatorOpen} onOpenChange={setCreatorOpen} modal={true}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                    {creatorNome}
                    <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" sideOffset={4} collisionPadding={16}>
                  <Command>
                    <CommandInput placeholder="Buscar usuário..." value={creatorSearch} onValueChange={setCreatorSearch} />
                    <CommandList>
                      <CommandEmpty>Nenhum usuário</CommandEmpty>
                      {filteredUsuarios(creatorSearch).map(u => (
                        <CommandItem key={u.id} value={u.nome} onSelect={() => { setCreatorId(u.id); setCreatorOpen(false); }}>
                          {u.nome}
                        </CommandItem>
                      ))}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Agenda de quem */}
          <div className="space-y-1.5">
            <Label>Agenda de quem</Label>
            <Popover open={closerOpen} onOpenChange={setCloserOpen} modal={true}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                  {closerNome}
                  <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" sideOffset={4} collisionPadding={16}>
                <Command>
                  <CommandInput placeholder="Buscar usuário..." value={closerSearch} onValueChange={setCloserSearch} />
                  <CommandList>
                    <CommandEmpty>Nenhum usuário</CommandEmpty>
                    {filteredUsuarios(closerSearch).map(u => (
                      <CommandItem key={u.id} value={u.nome} onSelect={() => { setCloserId(u.id); setCloserOpen(false); }}>
                        {u.nome}
                      </CommandItem>
                    ))}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Horários disponíveis (slots) */}
          <div className="space-y-1.5">
            <Label>Data e Horário</Label>
            {!closerId && (
              <p className="text-xs text-muted-foreground">Selecione a agenda primeiro.</p>
            )}
            {closerId && isLoadingAgenda && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                Consultando agenda...
              </div>
            )}
            {closerId && !isLoadingAgenda && isErrorAgenda && (
              <p className="text-xs text-destructive">Erro ao consultar agenda. Tente novamente.</p>
            )}
            {closerId && !isLoadingAgenda && !isErrorAgenda && (!agendaSlots || agendaSlots.length === 0) && (
              <p className="text-xs text-muted-foreground">Nenhum horário disponível.</p>
            )}
            {closerId && !isLoadingAgenda && !isErrorAgenda && agendaSlots && agendaSlots.length > 0 && (
              <div className="space-y-3 max-h-48 overflow-y-auto rounded-md border border-border p-2">
                {Object.entries(groupedSlots).map(([day, slots]) => (
                  <div key={day} className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <CalendarDays className="h-3 w-3" />
                      {format(new Date(day + "T12:00:00"), "EEEE, dd/MM", { locale: ptBR })}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {slots.map((slot, i) => {
                        const isSelected = dateTime === slot.value;
                        return (
                          <Badge
                            key={i}
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer text-xs transition-colors ${
                              isSelected ? "" : "hover:bg-primary/10"
                            }`}
                            onClick={() => setDateTime(slot.value)}
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            {format(new Date(slot.value), "HH:mm")}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {dateTime && (
              <p className="text-xs text-primary font-medium mt-1">
                Selecionado: {format(new Date(dateTime), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </p>
            )}
          </div>

          {/* Lead search */}
          <div className="space-y-1.5">
            <Label>Lead</Label>
            {isLeadLocked ? (
              <div className="flex items-center h-9 px-3 rounded-md border border-input bg-muted text-sm">
                {selectedLead
                  ? `${selectedLead.nome} - ${selectedLead.empresa ?? ""} (#${selectedLead.lead_number})`
                  : "—"
                }
              </div>
            ) : (
              <Popover open={leadOpen} onOpenChange={setLeadOpen} modal={true}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                    {selectedLead
                      ? `${selectedLead.nome} - ${selectedLead.empresa ?? ""} (#${selectedLead.lead_number})`
                      : "Buscar lead..."
                    }
                    <Search className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0" align="start" sideOffset={4} collisionPadding={16}>
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Nome, empresa, lead #..." value={leadSearch} onValueChange={setLeadSearch} />
                    <CommandList>
                      {leadsLoading && <div className="p-3 text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="h-3 w-3 animate-spin" />Buscando...</div>}
                      <CommandEmpty>{leadSearch.length < 2 ? "Digite pelo menos 2 caracteres" : "Nenhum lead encontrado"}</CommandEmpty>
                      {(leads ?? []).map((l: any) => (
                        <CommandItem
                          key={l.id}
                          value={`${l.nome}-${l.id}`}
                          onSelect={() => {
                            setSelectedLead({ id: l.id, nome: l.nome, empresa: l.empresa, lead_number: l.lead_number });
                            setLeadOpen(false);
                          }}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm">{l.nome ?? "Sem nome"} <span className="text-muted-foreground text-xs">#{l.lead_number}</span></span>
                            <span className="text-xs text-muted-foreground">{l.empresa ?? "—"}</span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Agendando..." : "Agendar Reunião"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
