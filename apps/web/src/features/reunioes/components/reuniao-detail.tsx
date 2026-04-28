"use client";

import { ExternalLink, Video, FileText, Calendar, Clock, User, Users, Hash } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { formatDateTime } from "@/shared/lib/date";
import type { ReuniaoDetail } from "@sales-hub/contracts";

// ─── Status helpers ────────────────────────────────────────────────────────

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

// ─── Field helper ──────────────────────────────────────────────────────────

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value ?? "—"}</p>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────

interface Props {
  reuniao: ReuniaoDetail;
}

export function ReuniaoDetailView({ reuniao }: Props) {
  const statusLabel = reuniao.statusId ? (STATUS_LABEL[reuniao.statusId] ?? `Status ${reuniao.statusId}`) : null;
  const statusClass = statusLabel ? (STATUS_CLASS[statusLabel] ?? "bg-muted text-muted-foreground border-border") : null;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">
              {reuniao.leadNome ?? "Lead sem nome"}
            </h1>
            {reuniao.leadNumber && (
              <span className="flex items-center gap-0.5 text-sm text-muted-foreground font-mono">
                <Hash className="h-3.5 w-3.5" />
                {reuniao.leadNumber}
              </span>
            )}
          </div>
          {reuniao.leadEmpresa && (
            <p className="text-sm text-muted-foreground">{reuniao.leadEmpresa}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {statusLabel && statusClass && (
            <Badge variant="outline" className={statusClass}>
              {statusLabel}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Coluna principal (2/3) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Dados da Reunião */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Dados da Reunião
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="Agendada para"
                  value={formatDateTime(reuniao.dataAgendada)}
                />
                {reuniao.dataFinalAgendada && (
                  <Field
                    label="Término previsto"
                    value={formatDateTime(reuniao.dataFinalAgendada)}
                  />
                )}
                {reuniao.dataRealizada && (
                  <Field
                    label="Realizada em"
                    value={formatDateTime(reuniao.dataRealizada)}
                  />
                )}
                {reuniao.duracao != null && (
                  <Field
                    label="Duração"
                    value={
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        {reuniao.duracao} min
                      </span>
                    }
                  />
                )}
                {reuniao.resultado && (
                  <Field label="Resultado" value={reuniao.resultado} />
                )}
              </div>

              {/* Links */}
              {(reuniao.linkReuniao || reuniao.linkGravacao || reuniao.linkTranscricao) && (
                <>
                  <Separator className="my-4 bg-border" />
                  <div className="flex flex-wrap gap-2">
                    {reuniao.linkReuniao && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="gap-1.5"
                      >
                        <a href={reuniao.linkReuniao} target="_blank" rel="noopener noreferrer">
                          <Video className="h-3.5 w-3.5" />
                          Google Meet
                        </a>
                      </Button>
                    )}
                    {reuniao.linkGravacao && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="gap-1.5"
                      >
                        <a href={reuniao.linkGravacao} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Gravação
                        </a>
                      </Button>
                    )}
                    {reuniao.linkTranscricao && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="gap-1.5"
                      >
                        <a href={reuniao.linkTranscricao} target="_blank" rel="noopener noreferrer">
                          <FileText className="h-3.5 w-3.5" />
                          Transcrição
                        </a>
                      </Button>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Observações */}
          {reuniao.observacoes && (
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Observações</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {reuniao.observacoes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Coluna lateral (1/3) */}
        <div className="space-y-6">

          {/* Lead */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Lead
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Nome" value={reuniao.leadNome} />
              <Field label="Email" value={reuniao.leadEmail} />
              <Field label="Empresa" value={reuniao.leadEmpresa} />
            </CardContent>
          </Card>

          {/* Responsáveis */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Responsáveis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Closer" value={reuniao.closerNome} />
              <Field label="SDR" value={reuniao.sdrNome} />
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
