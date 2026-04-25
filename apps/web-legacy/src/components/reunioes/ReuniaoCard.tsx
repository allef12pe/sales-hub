import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock, User, Users, Calendar, Video } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import type { PaginatedReuniao } from "@/hooks/useReunioesPaginated";

const STATUS_COLORS: Record<string, string> = {
  "Agendada": "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "Realizada": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  "No-Show": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "Cancelada": "bg-destructive/10 text-destructive border-destructive/20",
  "Retorno": "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

interface Props {
  reuniao: PaginatedReuniao;
  onDetail: (r: PaginatedReuniao) => void;
}

export function ReuniaoCard({ reuniao, onDetail }: Props) {
  const statusColor = STATUS_COLORS[reuniao.status_label] ?? "bg-muted text-muted-foreground";
  const dt = new Date(reuniao.data_inicial_agendada);

  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onDetail(reuniao)}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm truncate">
                {reuniao.lead_nome ?? `Lead #${reuniao.lead_number ?? reuniao.lead_id}`}
              </p>
              {reuniao.lead_number && (
                <span className="text-[10px] text-muted-foreground font-mono">#{reuniao.lead_number}</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">{reuniao.lead_empresa ?? "—"}</p>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 ${statusColor}`}>
              {reuniao.status_label}
            </Badge>
            {reuniao.tipo_nome && reuniao.tipo_nome !== "—" && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5">
                {reuniao.tipo_nome}
              </Badge>
            )}
          </div>
        </div>

        <Separator />

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            <span>{format(dt, "EEE, dd 'de' MMM", { locale: ptBR })}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {format(dt, "HH:mm")}
              {reuniao.duracao ? ` (${reuniao.duracao}min)` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            <span className="truncate max-w-[120px]">{reuniao.closer_nome ?? "—"}</span>
          </div>
          {reuniao.sdr_nome && (
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span className="truncate max-w-[120px]">{reuniao.sdr_nome}</span>
            </div>
          )}
        </div>

        {reuniao.link_reuniao && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={(e) => {
                e.stopPropagation();
                window.open(reuniao.link_reuniao!, "_blank");
              }}
            >
              <Video className="h-3.5 w-3.5 text-primary" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
