import { useState } from "react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Video, Pencil, Trash2, Plus, Filter, Clock, User, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useReunioes, type Reuniao } from "@/hooks/useReunioes";
import { useAllUsuarios } from "@/hooks/useAdminData";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import CriarReuniaoModal from "@/components/reunioes/CriarReuniaoModal";

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  agendada: { label: "Agendada", variant: "default" },
  realizada: { label: "Realizada", variant: "secondary" },
  cancelada: { label: "Cancelada", variant: "destructive" },
  noshow: { label: "No-Show", variant: "outline" },
};

function ReuniaoCard({ reuniao, currentUserId, onDetail }: { reuniao: Reuniao; currentUserId?: number; onDetail: (r: Reuniao) => void }) {
  const agendaLabel = reuniao.closer_id === currentUserId ? "Para mim" : reuniao.closer_nome ?? "—";
  const statusCfg = STATUS_CONFIG[reuniao.status ?? ""] ?? { label: reuniao.status ?? "—", variant: "outline" as const };

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => onDetail(reuniao)}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="font-semibold text-sm truncate">{reuniao.lead_nome ?? `Lead #${reuniao.lead_number ?? reuniao.lead_id}`}</p>
            <p className="text-xs text-muted-foreground truncate">{reuniao.lead_empresa ?? "—"}</p>
          </div>
          <Badge variant={statusCfg.variant} className="shrink-0 ml-2 text-xs">{statusCfg.label}</Badge>
        </div>
        <Separator />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {format(new Date(reuniao.data_inicial_agendada), "dd/MM HH:mm", { locale: ptBR })}
          </div>
          <div className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            <span className="truncate max-w-[100px]">{agendaLabel}</span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            <span>Marcou: {reuniao.creator_nome ?? reuniao.sdr_nome ?? "—"}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {reuniao.link_reuniao && (
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={(e) => { e.stopPropagation(); window.open(reuniao.link_reuniao!, "_blank"); }}>
              <Video className="h-3.5 w-3.5 text-primary" />
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={(e) => { e.stopPropagation(); onDetail(reuniao); }}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ReuniaoDetailModal({ reuniao, open, onClose }: { reuniao: Reuniao | null; open: boolean; onClose: () => void }) {
  if (!reuniao) return null;
  const statusCfg = STATUS_CONFIG[reuniao.status ?? ""] ?? { label: reuniao.status ?? "—", variant: "outline" as const };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes da Reunião
            <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
          </DialogTitle>
          <DialogDescription>Informações completas da reunião e do lead.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Lead</p>
              <p className="font-medium">{reuniao.lead_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Empresa</p>
              <p className="font-medium">{reuniao.lead_empresa ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Email</p>
              <p className="font-medium">{reuniao.lead_email ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Telefone</p>
              <p className="font-medium">{reuniao.lead_telefone ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Faturamento</p>
              <p className="font-medium">{reuniao.lead_faturamento ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Agenda de</p>
              <p className="font-medium">{reuniao.closer_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Agendada para</p>
              <p className="font-medium">{format(new Date(reuniao.data_inicial_agendada), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
            </div>
            {reuniao.data_realizada && (
              <div>
                <p className="text-muted-foreground text-xs">Realizada em</p>
                <p className="font-medium">{format(new Date(reuniao.data_realizada), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
              </div>
            )}
          </div>
          {reuniao.observacoes && (
            <div>
              <p className="text-muted-foreground text-xs mb-1">Observações</p>
              <p className="text-sm bg-muted/50 p-2 rounded">{reuniao.observacoes}</p>
            </div>
          )}
          <div className="flex gap-2">
            {reuniao.link_reuniao && (
              <Button size="sm" variant="outline" onClick={() => window.open(reuniao.link_reuniao!, "_blank")}>
                <Video className="h-4 w-4 mr-1" /> Google Meet
              </Button>
            )}
            {reuniao.link_gravacao && (
              <Button size="sm" variant="outline" onClick={() => window.open(reuniao.link_gravacao!, "_blank")}>
                Gravação
              </Button>
            )}
            {reuniao.lead_id && (
              <Button size="sm" variant="outline" onClick={() => window.open(`https://app.nutshell.com/lead/id/${reuniao.lead_id}`, "_blank")}>
                Nutshell
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Reunioes() {
  const { user } = useAuth();
  const { canCreateMeetings, canViewAgenda } = usePermissoes();

  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [closerFilter, setCloserFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("desc");
  const [selectedReuniao, setSelectedReuniao] = useState<Reuniao | null>(null);
  const [criarOpen, setCriarOpen] = useState(false);

  const { data: usuarios } = useAllUsuarios();
  const { data: reunioes, isLoading, refetch } = useReunioes(
    startDate, endDate,
    statusFilter || undefined,
    closerFilter ? Number(closerFilter) : undefined
  );

  const sorted = [...(reunioes ?? [])].sort((a, b) => {
    const da = new Date(a.data_inicial_agendada).getTime();
    const db = new Date(b.data_inicial_agendada).getTime();
    return sortBy === "asc" ? da - db : db - da;
  });

  return (
    <div className="flex flex-col h-full min-h-0 max-w-7xl mx-auto w-full">
      {/* Fixed header */}
      <div className="shrink-0 bg-background pb-4 space-y-4 border-b border-border">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Reuniões</h1>
            <p className="text-sm text-muted-foreground">Gerencie e acompanhe todas as reuniões</p>
          </div>
          {canCreateMeetings && (
            <Button onClick={() => setCriarOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Nova Reunião
            </Button>
          )}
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
                <label className="text-xs text-muted-foreground">Status</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="Todos" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="agendada">Agendada</SelectItem>
                    <SelectItem value="realizada">Realizada</SelectItem>
                    <SelectItem value="cancelada">Cancelada</SelectItem>
                    <SelectItem value="noshow">No-Show</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {canViewAgenda && (
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Agenda de</label>
                  <Select value={closerFilter} onValueChange={setCloserFilter}>
                    <SelectTrigger className="w-44"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {(usuarios ?? []).filter(u => u.ativo).map(u => (
                        <SelectItem key={u.id} value={String(u.id)}>{u.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Ordenar</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Mais recente</SelectItem>
                    <SelectItem value="asc">Mais antiga</SelectItem>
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
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Nenhuma reunião encontrada no período selecionado.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map(r => (
              <ReuniaoCard
                key={r.id}
                reuniao={r}
                currentUserId={user?.analyticsId}
                onDetail={setSelectedReuniao}
              />
            ))}
          </div>
        )}
      </div>

      <ReuniaoDetailModal
        reuniao={selectedReuniao}
        open={!!selectedReuniao}
        onClose={() => setSelectedReuniao(null)}
      />

      <CriarReuniaoModal
        open={criarOpen}
        onClose={() => setCriarOpen(false)}
        onCreated={() => { setCriarOpen(false); refetch(); }}
      />
    </div>
  );
}
