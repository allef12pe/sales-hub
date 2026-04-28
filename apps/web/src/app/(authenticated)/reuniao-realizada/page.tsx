"use client";

import { useState } from "react";
import { CheckCircle2, Clock, Search, X, ClipboardList } from "lucide-react";
import Link from "next/link";
import { useReunioes, useUpdateReuniao } from "@/features/reunioes";
import { useReunioesPendentes } from "@/features/reuniao-realizada";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Separator } from "@/shared/ui/separator";
import { formatDateTime } from "@/shared/lib/date";
import type { ReuniaoSummary } from "@sales-hub/contracts";

// ─── Opções de resultado ───────────────────────────────────────────────────

const RESULTADO_OPCOES = ["Won", "No-Show", "Sem interesse", "Sem resposta", "Retorno"];

// ─── Formulário inline ─────────────────────────────────────────────────────

interface RegisterFormProps {
  reuniao: ReuniaoSummary;
  onClose: () => void;
}

function RegisterForm({ reuniao, onClose }: RegisterFormProps) {
  const update = useUpdateReuniao();
  const [statusId, setStatusId] = useState("2"); // default RR
  const [resultado, setResultado] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [dataRealizada, setDataRealizada] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16); // datetime-local format
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    update.mutate(
      {
        id: reuniao.id,
        data: {
          statusId,
          resultado: resultado || null,
          observacoes: observacoes || null,
          dataRealizada: dataRealizada ? new Date(dataRealizada).toISOString() : null,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Card className="bg-card border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              {reuniao.leadNome ?? "Lead sem nome"}
            </CardTitle>
            {reuniao.leadEmpresa && (
              <p className="text-xs text-muted-foreground mt-0.5">{reuniao.leadEmpresa}</p>
            )}
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Status */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">Status</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "2", label: "Realizada" },
                { id: "3", label: "No-Show" },
                { id: "4", label: "Cancelada" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusId(s.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    statusId === s.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-muted-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resultado */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">Resultado</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {RESULTADO_OPCOES.map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setResultado(op)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    resultado === op
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-muted-foreground"
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
            <Input
              placeholder="Ou escreva o resultado..."
              value={resultado}
              onChange={(e) => setResultado(e.target.value)}
              className="h-8 text-sm"
            />
          </div>

          {/* Data Realizada */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">Data de realização</label>
            <input
              type="datetime-local"
              value={dataRealizada}
              onChange={(e) => setDataRealizada(e.target.value)}
              className="w-full h-8 text-sm px-3 rounded-md border border-input bg-background text-foreground"
            />
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">Observações (opcional)</label>
            <textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={3}
              placeholder="Notas sobre a reunião..."
              className="w-full text-sm px-3 py-2 rounded-md border border-input bg-background text-foreground resize-none"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="submit" size="sm" disabled={update.isPending} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {update.isPending ? "Salvando..." : "Registrar"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
          </div>

          {update.isError && (
            <p className="text-xs text-destructive">Erro ao salvar. Tente novamente.</p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

// ─── Card de reunião pendente ──────────────────────────────────────────────

interface PendingCardProps {
  reuniao: ReuniaoSummary;
  onSelect: (r: ReuniaoSummary) => void;
  selected: boolean;
}

function PendingCard({ reuniao, onSelect, selected }: PendingCardProps) {
  return (
    <button
      onClick={() => onSelect(reuniao)}
      className={`w-full text-left p-3 rounded-lg border transition-colors ${
        selected
          ? "border-primary bg-primary/5"
          : "border-border hover:border-muted-foreground bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{reuniao.leadNome ?? "Lead sem nome"}</p>
          {reuniao.leadEmpresa && (
            <p className="text-xs text-muted-foreground truncate">{reuniao.leadEmpresa}</p>
          )}
        </div>
        <Badge variant="outline" className="text-xs shrink-0">
          {reuniao.closerNome ?? "—"}
        </Badge>
      </div>
      <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" />
        {formatDateTime(reuniao.dataAgendada)}
      </div>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────

// ─── Pendentes de feedback section ────────────────────────────────────────────

function PendentesFeedbackSection() {
  const { data, isLoading } = useReunioesPendentes();

  if (!isLoading && (!data || data.total === 0)) return null;

  return (
    <>
      <Separator />
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Aguardando preenchimento de perfil</h2>
          {data && data.total > 0 && (
            <Badge className="text-xs">{data.total}</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Reuniões realizadas que ainda não tiveram o perfil BANT preenchido.
        </p>

        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 bg-card rounded-lg animate-pulse" />
            ))}
          </div>
        )}

        <div className="space-y-2">
          {data?.data.map((r) => (
            <Link
              key={r.id}
              href={`/reuniao-realizada/${r.id}`}
              className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/40 bg-card transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{r.leadNome ?? "Lead sem nome"}</p>
                {r.leadEmpresa && (
                  <p className="text-xs text-muted-foreground truncate">{r.leadEmpresa}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                {r.closerNome && (
                  <Badge variant="outline" className="text-xs">{r.closerNome}</Badge>
                )}
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(r.dataAgendada)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────

export default function ReuniaoRealizadaPage() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ReuniaoSummary | null>(null);

  // Busca agendadas (statusId=1) e retornos (statusId=5)
  const agendadas = useReunioes({ pageSize: 50, statusId: "1", search });
  const retornos = useReunioes({ pageSize: 50, statusId: "5", search });

  const pending = [
    ...(agendadas.data?.data ?? []),
    ...(retornos.data?.data ?? []),
  ].sort((a, b) => b.dataAgendada.localeCompare(a.dataAgendada));

  const isLoading = agendadas.isLoading || retornos.isLoading;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Registrar Reunião Realizada</h1>
        <p className="text-sm text-muted-foreground">
          Selecione uma reunião agendada para registrar o resultado.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Lista de pendentes */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por lead ou empresa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {isLoading && (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-card rounded-lg animate-pulse" />
              ))}
            </div>
          )}

          {!isLoading && pending.length === 0 && (
            <Card className="bg-card">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Nenhuma reunião agendada pendente.
              </CardContent>
            </Card>
          )}

          <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {pending.map((r) => (
              <PendingCard
                key={r.id}
                reuniao={r}
                onSelect={setSelected}
                selected={selected?.id === r.id}
              />
            ))}
          </div>
        </div>

        {/* Formulário */}
        <div>
          {selected ? (
            <RegisterForm
              reuniao={selected}
              onClose={() => setSelected(null)}
            />
          ) : (
            <Card className="bg-card">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Selecione uma reunião à esquerda para registrar o resultado.
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <PendentesFeedbackSection />
    </div>
  );
}
