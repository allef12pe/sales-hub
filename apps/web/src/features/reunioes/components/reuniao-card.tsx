"use client";

import Link from "next/link";
import { Calendar, Clock, User, Users, Video } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { formatDate, formatTime } from "@/shared/lib/date";
import type { ReuniaoSummary } from "@sales-hub/contracts";

// Mapeamento de statusId → label + cor (será enriquecido quando tivermos a tabela de status)
const STATUS_LABEL: Record<string, string> = {
  "1": "Agendada",
  "2": "Realizada",
  "3": "No-Show",
  "4": "Cancelada",
  "5": "Retorno",
};

const STATUS_CLASS: Record<string, string> = {
  "Agendada": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Realizada": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "No-Show": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Cancelada": "bg-destructive/10 text-destructive border-destructive/20",
  "Retorno": "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

interface Props {
  reuniao: ReuniaoSummary;
}

export function ReuniaoCard({ reuniao }: Props) {
  const statusLabel = reuniao.statusId ? (STATUS_LABEL[reuniao.statusId] ?? `Status ${reuniao.statusId}`) : null;
  const statusClass = statusLabel ? (STATUS_CLASS[statusLabel] ?? "bg-muted text-muted-foreground border-border") : null;

  return (
    <Link href={`/reunioes/${reuniao.id}`}>
      <Card className="hover:shadow-md hover:border-border/80 transition-all cursor-pointer group bg-card">
        <CardContent className="p-4 space-y-3">

          {/* Header: lead + status */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-sm truncate text-foreground">
                  {reuniao.leadNome ?? `Lead #${reuniao.leadNumber ?? reuniao.id}`}
                </p>
                {reuniao.leadNumber && (
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                    #{reuniao.leadNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {reuniao.leadEmpresa ?? "—"}
              </p>
            </div>
            {statusLabel && statusClass && (
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 shrink-0 ${statusClass}`}>
                {statusLabel}
              </Badge>
            )}
          </div>

          <Separator className="bg-border" />

          {/* Data e hora */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formatDate(reuniao.dataAgendada)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>
                {formatTime(reuniao.dataAgendada)}
                {reuniao.duracao ? ` (${reuniao.duracao}min)` : ""}
              </span>
            </div>
          </div>

          {/* Responsáveis */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate max-w-[120px]">{reuniao.closerNome ?? "—"}</span>
            </div>
            {reuniao.sdrNome && (
              <div className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate max-w-[120px]">{reuniao.sdrNome}</span>
              </div>
            )}
          </div>

          {/* Link da reunião */}
          {reuniao.linkReuniao && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <a
                href={reuniao.linkReuniao}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Video className="h-3.5 w-3.5" />
                Abrir link
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function ReuniaoCardSkeleton() {
  return (
    <Card className="bg-card">
      <CardContent className="p-4 space-y-3 animate-pulse">
        <div className="flex justify-between gap-2">
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-3/4 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
          <div className="h-5 w-16 rounded bg-muted shrink-0" />
        </div>
        <div className="h-px bg-muted" />
        <div className="flex gap-4">
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="h-3 w-16 rounded bg-muted" />
        </div>
        <div className="flex gap-4">
          <div className="h-3 w-28 rounded bg-muted" />
        </div>
      </CardContent>
    </Card>
  );
}
