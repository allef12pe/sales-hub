"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Building2, User, Clock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { formatDateTime } from "@/shared/lib/date";
import { useSaveReuniaoFeedback } from "../hooks/use-reuniao-feedback";
import type { ReuniaoFeedbackResponse, ReuniaoFeedbackBody } from "@sales-hub/contracts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
      {children}
    </label>
  );
}

function TextArea({
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className="w-full text-sm px-3 py-2 rounded-md border border-input bg-background text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

function BoolToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null | undefined;
  onChange: (v: boolean | null) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-sm">{label}</span>
      <div className="flex gap-2">
        {[
          { val: true, label: "Sim" },
          { val: false, label: "Não" },
          { val: null, label: "—" },
        ].map(({ val, label: l }) => (
          <button
            key={String(val)}
            type="button"
            onClick={() => onChange(val)}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
              value === val
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-muted-foreground"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Form state ───────────────────────────────────────────────────────────────

interface FormState {
  resultado: string;
  observacoes: string;
  budget: boolean | null;
  authority: boolean | null;
  need: boolean | null;
  timing: boolean | null;
  personalidade: string;
  comunicacao: string;
  motivacao: string;
  gatilhos: string;
  duvidas: string;
  objecoes: string;
  pontosConexao: string;
  concorrentes: string;
  expectativas: string;
  observacao: string;
  jaImportou: boolean | null;
  pesquisouServicos: boolean | null;
  cargoEmpresa: string;
  valorInvestimento: string;
  ramoAtuacao: string;
  perfilNegocio: string;
}

function initState(data: ReuniaoFeedbackResponse): FormState {
  const p = data.perfil;
  return {
    resultado: data.resultado ?? "",
    observacoes: data.observacoes ?? "",
    budget: p?.budget ?? null,
    authority: p?.authority ?? null,
    need: p?.need ?? null,
    timing: p?.timing ?? null,
    personalidade: p?.personalidade ?? "",
    comunicacao: p?.comunicacao ?? "",
    motivacao: p?.motivacao ?? "",
    gatilhos: p?.gatilhos ?? "",
    duvidas: p?.duvidas ?? "",
    objecoes: p?.objecoes ?? "",
    pontosConexao: p?.pontosConexao ?? "",
    concorrentes: p?.concorrentes ?? "",
    expectativas: p?.expectativas ?? "",
    observacao: p?.observacao ?? "",
    jaImportou: p?.jaImportou ?? null,
    pesquisouServicos: p?.pesquisouServicos ?? null,
    cargoEmpresa: p?.cargoEmpresa ?? "",
    valorInvestimento: p?.valorInvestimento ?? "",
    ramoAtuacao: p?.ramoAtuacao ?? "",
    perfilNegocio: p?.perfilNegocio ?? "",
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

interface ReuniaoFeedbackFormProps {
  data: ReuniaoFeedbackResponse;
  onSaved?: () => void;
}

export function ReuniaoFeedbackForm({ data, onSaved }: ReuniaoFeedbackFormProps) {
  const [form, setForm] = useState<FormState>(() => initState(data));
  const save = useSaveReuniaoFeedback();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const body: ReuniaoFeedbackBody = {
      resultado: form.resultado || null,
      observacoes: form.observacoes || null,
      perfil: {
        budget: form.budget,
        authority: form.authority,
        need: form.need,
        timing: form.timing,
        personalidade: form.personalidade || null,
        comunicacao: form.comunicacao || null,
        motivacao: form.motivacao || null,
        gatilhos: form.gatilhos || null,
        duvidas: form.duvidas || null,
        objecoes: form.objecoes || null,
        pontosConexao: form.pontosConexao || null,
        concorrentes: form.concorrentes || null,
        expectativas: form.expectativas || null,
        observacao: form.observacao || null,
        jaImportou: form.jaImportou,
        pesquisouServicos: form.pesquisouServicos,
        cargoEmpresa: form.cargoEmpresa || null,
        valorInvestimento: form.valorInvestimento || null,
        ramoAtuacao: form.ramoAtuacao || null,
        perfilNegocio: form.perfilNegocio || null,
      },
    };

    save.mutate(
      { reuniaoId: data.reuniaoId, data: body },
      {
        onSuccess: () => {
          toast.success("Feedback salvo com sucesso!");
          onSaved?.();
        },
        onError: () => {
          toast.error("Erro ao salvar feedback.");
        },
      },
    );
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">

      {/* Header info */}
      <Card className="bg-card">
        <CardContent className="py-4 space-y-2">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-semibold">{data.leadNome ?? "Lead sem nome"}</span>
            {data.leadEmpresa && (
              <Badge variant="outline" className="text-xs">{data.leadEmpresa}</Badge>
            )}
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {data.closerNome && (
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" /> Closer: {data.closerNome}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDateTime(data.dataAgendada)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Resultado rápido */}
      <div className="space-y-1.5">
        <SectionLabel>Resultado da reunião</SectionLabel>
        <Input
          placeholder="Ex: Won, No-Show, Retorno..."
          value={form.resultado}
          onChange={(e) => set("resultado", e.target.value)}
          className="h-9"
        />
      </div>

      {/* Tabs com seções */}
      <Tabs defaultValue="bant">
        <TabsList className="w-full grid grid-cols-4 h-auto">
          <TabsTrigger value="bant" className="text-xs">BANT</TabsTrigger>
          <TabsTrigger value="comportamental" className="text-xs">Comportamental</TabsTrigger>
          <TabsTrigger value="negocio" className="text-xs">Negócio</TabsTrigger>
          <TabsTrigger value="observacoes" className="text-xs">Observações</TabsTrigger>
        </TabsList>

        {/* ── BANT ── */}
        <TabsContent value="bant" className="mt-4 space-y-1">
          <BoolToggle label="Budget (orçamento disponível)" value={form.budget} onChange={(v) => set("budget", v)} />
          <BoolToggle label="Authority (tem autoridade de decisão)" value={form.authority} onChange={(v) => set("authority", v)} />
          <BoolToggle label="Need (tem necessidade clara)" value={form.need} onChange={(v) => set("need", v)} />
          <BoolToggle label="Timing (momento adequado)" value={form.timing} onChange={(v) => set("timing", v)} />
        </TabsContent>

        {/* ── Comportamental ── */}
        <TabsContent value="comportamental" className="mt-4 space-y-4">
          <div>
            <SectionLabel>Personalidade</SectionLabel>
            <Input value={form.personalidade} onChange={(e) => set("personalidade", e.target.value)} placeholder="Ex: Analítico, Expressivo..." className="h-9" />
          </div>
          <div>
            <SectionLabel>Comunicação</SectionLabel>
            <Input value={form.comunicacao} onChange={(e) => set("comunicacao", e.target.value)} placeholder="Ex: Visual, Auditivo..." className="h-9" />
          </div>
          <div>
            <SectionLabel>Motivação</SectionLabel>
            <TextArea value={form.motivacao} onChange={(v) => set("motivacao", v)} placeholder="O que motiva o lead..." />
          </div>
          <div>
            <SectionLabel>Gatilhos</SectionLabel>
            <TextArea value={form.gatilhos} onChange={(v) => set("gatilhos", v)} placeholder="Gatilhos identificados..." />
          </div>
          <div>
            <SectionLabel>Dúvidas levantadas</SectionLabel>
            <TextArea value={form.duvidas} onChange={(v) => set("duvidas", v)} placeholder="Principais dúvidas..." />
          </div>
          <div>
            <SectionLabel>Objeções</SectionLabel>
            <TextArea value={form.objecoes} onChange={(v) => set("objecoes", v)} placeholder="Objeções apresentadas..." />
          </div>
          <div>
            <SectionLabel>Pontos de conexão</SectionLabel>
            <TextArea value={form.pontosConexao} onChange={(v) => set("pontosConexao", v)} placeholder="Interesses em comum..." />
          </div>
          <div>
            <SectionLabel>Concorrentes mencionados</SectionLabel>
            <Input value={form.concorrentes} onChange={(e) => set("concorrentes", e.target.value)} placeholder="Quais concorrentes..." className="h-9" />
          </div>
          <div>
            <SectionLabel>Expectativas</SectionLabel>
            <TextArea value={form.expectativas} onChange={(v) => set("expectativas", v)} placeholder="O que o lead espera..." />
          </div>
        </TabsContent>

        {/* ── Dados Negócio ── */}
        <TabsContent value="negocio" className="mt-4 space-y-4">
          <div>
            <SectionLabel>Cargo na empresa</SectionLabel>
            <Input value={form.cargoEmpresa} onChange={(e) => set("cargoEmpresa", e.target.value)} placeholder="CEO, Diretor Comercial..." className="h-9" />
          </div>
          <div>
            <SectionLabel>Ramo de atuação</SectionLabel>
            <Input value={form.ramoAtuacao} onChange={(e) => set("ramoAtuacao", e.target.value)} placeholder="Tecnologia, Saúde..." className="h-9" />
          </div>
          <div>
            <SectionLabel>Perfil do negócio</SectionLabel>
            <TextArea value={form.perfilNegocio} onChange={(v) => set("perfilNegocio", v)} placeholder="Descreva o modelo de negócio..." />
          </div>
          <div>
            <SectionLabel>Valor de investimento (R$)</SectionLabel>
            <Input value={form.valorInvestimento} onChange={(e) => set("valorInvestimento", e.target.value)} placeholder="Ex: 5000.00" className="h-9" />
          </div>
          <div className="space-y-1">
            <BoolToggle label="Já importou (produto/serviço similar)" value={form.jaImportou} onChange={(v) => set("jaImportou", v)} />
            <BoolToggle label="Pesquisou nossos serviços" value={form.pesquisouServicos} onChange={(v) => set("pesquisouServicos", v)} />
          </div>
        </TabsContent>

        {/* ── Observações ── */}
        <TabsContent value="observacoes" className="mt-4 space-y-4">
          <div>
            <SectionLabel>Observação interna (perfil)</SectionLabel>
            <TextArea value={form.observacao} onChange={(v) => set("observacao", v)} placeholder="Notas internas sobre o lead..." rows={4} />
          </div>
          <div>
            <SectionLabel>Observações da reunião</SectionLabel>
            <TextArea value={form.observacoes} onChange={(v) => set("observacoes", v)} placeholder="Resumo geral da reunião..." rows={4} />
          </div>
        </TabsContent>
      </Tabs>

      {/* Submit */}
      <div className="pt-2 flex gap-2">
        <Button type="submit" disabled={save.isPending} className="gap-1.5">
          <CheckCircle2 className="h-4 w-4" />
          {save.isPending ? "Salvando..." : "Salvar feedback"}
        </Button>
      </div>

      {save.isError && (
        <p className="text-xs text-destructive">Erro ao salvar. Tente novamente.</p>
      )}
    </form>
  );
}
