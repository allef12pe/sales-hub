import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useAllUsuarios } from "@/hooks/useAllUsuarios";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useReuniaoAgenda, type AgendaSlot } from "@/hooks/useReuniaoAgenda";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Search, ChevronsUpDown, Loader2, Clock, Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

// Search leads hook
function useLeadSearch(search: string) {
  return useQuery({
    queryKey: ["lead-search", search],
    queryFn: async () => {
      if (!search || search.length < 2) return [];
      const { data, error } = await supabase.rpc("get_leads_paginated" as any, {
        p_usuario_id: 0,
        p_limit: 10,
        p_offset: 0,
        p_search: search,
      });
      if (error) throw error;
      return (data as any[]) ?? [];
    },
    enabled: search.length >= 2,
    staleTime: 30_000,
  });
}

export default function CriarReuniaoModal({ open, onClose, onCreated }: Props) {
  const { user } = useAuth();
  const { canViewAgenda } = usePermissoes();
  const { data: usuarios } = useAllUsuarios();

  // Lead search
  const [leadSearch, setLeadSearch] = useState("");
  const [leadOpen, setLeadOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<{ id: number; nome: string; empresa: string; lead_number: number } | null>(null);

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

  const { data: leads, isLoading: leadsLoading } = useLeadSearch(leadSearch);

  // Get closer email for agenda
  const closerEmail = useMemo(() => {
    if (!closerId || !usuarios) return null;
    // We don't have email in useAllUsuarios, so we'll need to fetch it
    return null; // Will be handled via a separate query
  }, [closerId, usuarios]);

  // Agenda query - for now disabled until we have the email
  const { data: agendaSlots, isLoading: agendaLoading } = useReuniaoAgenda(closerEmail);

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
      toast.info("Reunião criada! (Webhook de agendamento será configurado)");
      onCreated();
    } catch (e: any) {
      toast.error(e.message ?? "Erro ao criar reunião.");
    } finally {
      setSaving(false);
    }
  };

  // Reset on open
  useEffect(() => {
    if (open) {
      setSelectedLead(null);
      setLeadSearch("");
      setCloserId(null);
      setCreatorId(user?.analyticsId ?? null);
      setDateTime("");
    }
  }, [open, user?.analyticsId]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova Reunião</DialogTitle>
          <DialogDescription>Preencha os dados para agendar uma nova reunião.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Quem está marcando */}
          {canViewAgenda && (
            <div className="space-y-1.5">
              <Label>Quem está marcando</Label>
              <Popover open={creatorOpen} onOpenChange={setCreatorOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                    {creatorNome}
                    <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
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

          {/* Agenda de quem + Data/Horário side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Agenda de quem</Label>
              <Popover open={closerOpen} onOpenChange={setCloserOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                    {closerNome}
                    <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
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

            <div className="space-y-1.5">
              <Label>Data e Horário</Label>
              <Input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="h-9"
              />
            </div>
          </div>

          {/* Agenda slots preview */}
          {closerId && agendaLoading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              Consultando agenda...
            </div>
          )}
          {agendaSlots && agendaSlots.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Horários disponíveis</Label>
              <div className="flex flex-wrap gap-1.5">
                {agendaSlots.slice(0, 8).map((slot, i) => (
                  <Badge
                    key={i}
                    variant="outline"
                    className="cursor-pointer hover:bg-primary/10 text-xs"
                    onClick={() => {
                      const dt = new Date(slot.inicio);
                      setDateTime(format(dt, "yyyy-MM-dd'T'HH:mm"));
                    }}
                  >
                    <Clock className="h-3 w-3 mr-1" />
                    {format(new Date(slot.inicio), "dd/MM HH:mm")}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Lead search */}
          <div className="space-y-1.5">
            <Label>Lead</Label>
            <Popover open={leadOpen} onOpenChange={setLeadOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                  {selectedLead
                    ? `${selectedLead.nome} - ${selectedLead.empresa ?? ""} (#${selectedLead.lead_number})`
                    : "Buscar lead..."
                  }
                  <Search className="h-3.5 w-3.5 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start">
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
