import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  User, Building2, FileText, Calendar, CheckCircle2, Star, Target,
  MessageSquare, XCircle, DollarSign, Briefcase,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { RREntry } from "./ReuniaoRealizadaHistory";

function BoolBadge({ value, trueLabel = "Sim", falseLabel = "Não" }: { value: boolean; trueLabel?: string; falseLabel?: string }) {
  return value ? (
    <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-400 text-[11px] font-medium hover:bg-emerald-500/25">
      {trueLabel}
    </Badge>
  ) : (
    <Badge variant="destructive" className="text-[11px] font-medium">
      {falseLabel}
    </Badge>
  );
}

function ConfidenceStars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <span className="shrink-0 font-medium text-muted-foreground">{label}:</span>
      <span className="text-foreground">{children}</span>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="grid gap-2 text-sm">{children}</div>
    </div>
  );
}

function parseStageLabel(stage: string | null): string {
  if (!stage) return "—";
  try {
    const parsed = JSON.parse(stage);
    if (parsed?.nome) return parsed.nome;
  } catch { /* not JSON */ }
  return stage;
}

export default function ReuniaoRealizadaDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const stateEntry = (location.state as { entry?: RREntry })?.entry;
  const [entry, setEntry] = useState<RREntry | null | undefined>(stateEntry ?? undefined);

  useEffect(() => {
    if (stateEntry || !user?.nutshellId || !id) return;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_rr_history_by_closer", {
          _closer_id: Number(user.nutshellId),
        });
        if (error) throw error;
        const all = (Array.isArray(data) ? data : []) as unknown as RREntry[];
        const found = all.find((e) => String(e.id) === id);
        setEntry(found ?? null);
      } catch {
        setEntry(null);
      }
    })();
  }, [stateEntry, user?.nutshellId, id]);

  if (entry === undefined) {
    return (
      <div className="flex-1 overflow-auto pb-12">
        <div className="mx-auto max-w-3xl space-y-4 px-4 pt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground">
        <p className="text-lg font-medium">Registro não encontrado</p>
        <button
          onClick={() => navigate("/reuniao-realizada/history")}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Voltar ao histórico
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto pb-12">
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-6">
        {/* Dados da Lead */}
        <SectionCard title="Dados da Lead">
          <DetailRow icon={<FileText className="h-3.5 w-3.5" />} label="Número">{entry.lead_number ?? "—"}</DetailRow>
          <DetailRow icon={<User className="h-3.5 w-3.5" />} label="Nome">{entry.nome_lead ?? "—"}</DetailRow>
          <DetailRow icon={<Building2 className="h-3.5 w-3.5" />} label="Empresa">{entry.empresa_lead ?? "—"}</DetailRow>
        </SectionCard>

        {/* Informações Básicas */}
        <SectionCard title="Informações Básicas">
          <DetailRow icon={<User className="h-3.5 w-3.5" />} label="Closer">{entry.closer_nome ?? "—"}</DetailRow>
          <DetailRow icon={<Calendar className="h-3.5 w-3.5" />} label="Data/Hora Reunião">{entry.data_realizada ?? "—"}</DetailRow>
          <DetailRow icon={<User className="h-3.5 w-3.5" />} label="SDR">{entry.sdr_nome ?? "—"}</DetailRow>
        </SectionCard>

        {/* Avaliação Inicial */}
        <SectionCard title="Avaliação Inicial">
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Fechou">
            <BoolBadge value={entry.fechou === true} />
          </DetailRow>
          <DetailRow icon={<Star className="h-3.5 w-3.5" />} label="Confiança">
            <ConfidenceStars value={entry.confianca ?? 0} />
          </DetailRow>
          <DetailRow icon={<Target className="h-3.5 w-3.5" />} label="Stage">{parseStageLabel(entry.stage_lead)}</DetailRow>
        </SectionCard>

        {/* Processo de Vendas */}
        <SectionCard title="Processo de Vendas">
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Expectativas alinhadas">
            <BoolBadge value={entry.fez_alinhamento === true} />
          </DetailRow>
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="BANT preenchido">
            <BoolBadge value={entry.confirmou_bant === true} />
          </DetailRow>
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Decisores presentes">
            <BoolBadge value={entry.verificou_decisores === true} />
          </DetailRow>
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Produto resolve a dor">
            <span className="text-foreground">{entry.soluciona_dor ?? "—"}</span>
          </DetailRow>
          {entry.detalhes_dor && (
            <DetailRow icon={<MessageSquare className="h-3.5 w-3.5" />} label="Detalhes">{entry.detalhes_dor}</DetailRow>
          )}
        </SectionCard>

        {/* Proposta Comercial */}
        <SectionCard title="Proposta Comercial">
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Apresentou proposta">
            <BoolBadge value={!!entry.porposta_descricao} />
          </DetailRow>
          {entry.valor_proposta && (
            <DetailRow icon={<DollarSign className="h-3.5 w-3.5" />} label="Valor">{entry.valor_proposta}</DetailRow>
          )}
          {entry.produto && (
            <DetailRow icon={<Briefcase className="h-3.5 w-3.5" />} label="Produto">{entry.produto}</DetailRow>
          )}
        </SectionCard>

        {/* Follow-up */}
        <SectionCard title="Follow-up">
          {entry.descricao_cliente && (
            <DetailRow icon={<MessageSquare className="h-3.5 w-3.5" />} label="Mini briefing">{entry.descricao_cliente}</DetailRow>
          )}
          {entry.objecao_retorno && (
            <DetailRow icon={<XCircle className="h-3.5 w-3.5" />} label="Objeção">{entry.objecao_retorno}</DetailRow>
          )}
          <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Marcou retorno">
            <BoolBadge value={entry.marcou_retorno === true} />
          </DetailRow>
          {entry.data_retorno && (
            <DetailRow icon={<Calendar className="h-3.5 w-3.5" />} label="Data retorno">{entry.data_retorno}</DetailRow>
          )}
        </SectionCard>

        {/* Indicações */}
        <SectionCard title="Indicações">
          {entry.leads.length === 0 ? (
            <p className="text-sm italic text-muted-foreground">Nenhuma indicação registrada</p>
          ) : (
            <div className="space-y-3">
              {entry.leads.map((lead) => (
                <div key={lead.id} className="relative overflow-hidden rounded-xl border border-border bg-secondary/50 p-4">
                  <div className="absolute inset-y-0 left-0 w-1 bg-primary" />
                  <div className="grid gap-2 pl-3 text-sm">
                    <DetailRow icon={<FileText className="h-3.5 w-3.5" />} label="Lead Number">{lead.lead_number ?? "—"}</DetailRow>
                    {lead.observacao && (
                      <DetailRow icon={<MessageSquare className="h-3.5 w-3.5" />} label="Observações">{lead.observacao}</DetailRow>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
