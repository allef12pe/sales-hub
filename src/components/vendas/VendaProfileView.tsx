import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Pencil, Upload, Trash2, ExternalLink, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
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
import { useWonDetail, useUpdateWonField, useUpdateWonStatus, useCancelWon } from "@/hooks/useWonDetail";
import { useWonPagamentos, useSoftDeletePagamento, type WonPagamento } from "@/hooks/useWonPagamentos";
import { useWonCliente } from "@/hooks/useWonCliente";
import { useWonLeadPerfil } from "@/hooks/useWonLeadPerfil";
import { useWonStatuses } from "@/hooks/useAdminCrud";
import { DynamicFormBuilder } from "@/components/shared/DynamicFormBuilder";
import { useAllUsuarios } from "@/hooks/useAllUsuarios";
import { EditFieldModal } from "./EditFieldModal";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { getRequiredStatusFields, getMissingRequiredFields } from "@/lib/statusValidation";
import { MissingFieldsModal } from "@/components/shared/MissingFieldsModal";
import { useProximaEtapa } from "@/hooks/useProximaEtapa";

interface Props {
  wonId: number;
  onBack: () => void;
}

const currencyFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function CollapsibleSection({
  title,
  defaultOpen = true,
  children,
  badge,
}: {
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
      <CollapsibleContent className="pl-1 pb-2">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function InfoField({ label, value, onEdit }: { label: string; value?: string | null; onEdit?: () => void }) {
  return (
    <div className="flex items-center gap-1.5 group">
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</p>
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium">{value ?? "—"}</p>
          {onEdit && (
            <button
              onClick={onEdit}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-yellow-500 hover:text-yellow-400"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ChevronSteps({
  statuses,
  currentId,
  onClick,
}: {
  statuses: { id: number; label: string; ordem: number }[];
  currentId: number | null;
  onClick: (s: { id: number; label: string }) => void;
}) {
  const currentOrdem = statuses.find((s) => s.id === currentId)?.ordem ?? -1;
  return (
    <div className="flex items-stretch w-full">
      {statuses.map((s, i) => {
        const isActive = s.id === currentId;
        const isPast = currentId != null && s.ordem < currentOrdem;
        const isFirst = i === 0;
        const isLast = i === statuses.length - 1;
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
            onClick={() => onClick(s)}
          >
            <div
              className={`${bg} h-8 w-full flex items-center justify-center text-[10px] font-medium truncate px-4 transition-colors`}
              style={{ clipPath }}
              title={s.label}
            >
              {s.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function VendaProfileView({ wonId, onBack }: Props) {
  const navigate = useNavigate();
  const { data: won, isLoading } = useWonDetail(wonId);
  const { data: pagamentos, isLoading: loadingPag } = useWonPagamentos(wonId);
  const { data: cliente } = useWonCliente(wonId);
  const { data: perfil } = useWonLeadPerfil(wonId);
  const { data: statuses } = useWonStatuses();
  const { data: usuarios } = useAllUsuarios();
  const updateField = useUpdateWonField(wonId);
  const updateStatus = useUpdateWonStatus(wonId);
  const cancelWon = useCancelWon(wonId);
  const softDeletePag = useSoftDeletePagamento(wonId);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelPagId, setCancelPagId] = useState<number | null>(null);
  const [missingFields, setMissingFields] = useState<{ statusId: number; statusLabel: string } | null>(null);
  const [editModal, setEditModal] = useState<{
    label: string;
    field: string;
    type: "text" | "numeric" | "boolean" | "select" | "textarea" | "date";
    value: string;
    options?: { value: string; label: string }[];
  } | null>(null);

  const { data: proximaEtapaId } = useProximaEtapa("won", won?.status_id);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!won) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-muted-foreground">Venda não encontrada.</p>
        <Button variant="outline" size="sm" onClick={onBack}>
          Voltar
        </Button>
      </div>
    );
  }

  const sortedStatuses = [...(statuses ?? [])].sort((a, b) => a.ordem - b.ordem);
  const currentStatusIndex = sortedStatuses.findIndex((s) => s.id === won.status_id);
  const nextStatus =
    currentStatusIndex >= 0 && currentStatusIndex < sortedStatuses.length - 1
      ? sortedStatuses[currentStatusIndex + 1]
      : null;

  const userOptions = (usuarios ?? []).map((u) => ({ value: String(u.id), label: u.nome }));
  const closerOptions = userOptions;
  const sdrOptions = userOptions;

  const tryChangeStatus = async (statusId: number, statusLabel: string) => {
    const campos = await getRequiredStatusFields("won", wonId, statusId);
    const missing = getMissingRequiredFields(campos);
    if (missing.length > 0) {
      setMissingFields({ statusId, statusLabel });
      return;
    }
    updateStatus.mutate(statusId);
  };

  const handleNextStatus = async () => {
    if (!nextStatus) return;
    await tryChangeStatus(nextStatus.id, nextStatus.label);
  };

  const handleCancelWon = () => {
    cancelWon.mutate(undefined, {
      onSuccess: () => {
        onBack();
      },
    });
  };

  const handleUploadComprovante = async (pagamento: WonPagamento) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*,application/pdf";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const path = `won-${wonId}/${pagamento.id}-${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("comprovantes").upload(path, file);
      if (upErr) {
        toast({ title: "Erro no upload", description: upErr.message, variant: "destructive" });
        return;
      }
      const { data: urlData } = supabase.storage.from("comprovantes").getPublicUrl(path);
      toast({ title: "Comprovante enviado", description: "Upload realizado com sucesso." });
    };
    input.click();
  };

  // Produtos list for select
  const produtoOptions = won.produto_id ? [{ value: String(won.produto_id), label: won.produto_nome ?? "—" }] : [];

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      {/* HEADER (fixed) */}
      <div className="shrink-0 space-y-3 border-b border-border pb-4 bg-background sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">
              Venda de {won.lead_nome ?? "Lead"} #{won.id}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {nextStatus && (
              <Button size="sm" onClick={handleNextStatus} disabled={updateStatus.isPending}>
                Próxima etapa
              </Button>
            )}
            <Button size="sm" variant="destructive" onClick={() => setCancelDialogOpen(true)}>
              Cancelar venda
            </Button>
          </div>
        </div>

        {/* Header info grid — editable fields have yellow pencil, non-editable don't */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="group">
            <p className="text-[11px] text-muted-foreground uppercase">Valor</p>
            <div className="flex items-center gap-1.5">
              <p className="font-semibold text-base">{won.valor != null ? currencyFmt.format(won.valor) : "—"}</p>
              {won.cashback != null && won.cashback > 0 && (
                <Badge className="bg-yellow-500/15 text-yellow-500 border-yellow-500/30 text-[10px]" variant="outline">
                  {won.cashback}%
                </Badge>
              )}
              <button
                onClick={() =>
                  setEditModal({
                    label: "Valor",
                    field: "valor",
                    type: "numeric",
                    value: String(won.valor ?? ""),
                  })
                }
                className="opacity-0 group-hover:opacity-100 transition-opacity text-yellow-500 hover:text-yellow-400"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <InfoField
            label="Produto"
            value={won.produto_nome}
            onEdit={() =>
              setEditModal({
                label: "Produto",
                field: "produto_id",
                type: "select",
                value: String(won.produto_id ?? ""),
                options: produtoOptions,
              })
            }
          />

          <InfoField
            label="Closer"
            value={won.closer_nome}
            onEdit={() =>
              setEditModal({
                label: "Closer",
                field: "closer_id",
                type: "select",
                value: String(won.closer_id ?? ""),
                options: closerOptions,
              })
            }
          />

          <InfoField
            label="Assistência"
            value={won.sdr_nome}
            onEdit={() =>
              setEditModal({
                label: "Assistência (SDR)",
                field: "sdr_id",
                type: "select",
                value: String(won.sdr_id ?? ""),
                options: sdrOptions,
              })
            }
          />

          <div className="group">
            <p className="text-[11px] text-muted-foreground uppercase">Lead</p>
            <div className="flex items-center gap-1.5">
              <button
                className="font-medium text-primary hover:underline text-left text-sm"
                onClick={() => navigate(`/leads/${won.lead_number}`)}
              >
                {won.lead_nome ?? `#${won.lead_number}`}
              </button>
            </div>
          </div>

          <InfoField
            label="Data da venda"
            value={won.data_won ? format(new Date(won.data_won), "dd/MM/yyyy HH:mm", { locale: ptBR }) : null}
            onEdit={() =>
              setEditModal({
                label: "Data da venda",
                field: "data_won",
                type: "date",
                value: won.data_won ? new Date(won.data_won).toISOString().slice(0, 16) : "",
              })
            }
          />

          {/* Non-editable fields — no pencil */}
          <InfoField label="Criado por" value={won.creator_nome} />
          <InfoField
            label="Criado em"
            value={won.created_at ? format(new Date(won.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR }) : null}
          />
        </div>

        {/* Chevron steps (below grid) */}
        {sortedStatuses.length > 0 && (
          <ChevronSteps
            statuses={sortedStatuses}
            currentId={won.status_id}
            onClick={(s) => tryChangeStatus(s.id, s.label)}
          />
        )}
      </div>

      {/* SCROLLABLE CONTENT */}
      <div className="flex-1 min-h-0 flex flex-col">
        <Tabs defaultValue="etapa" className="flex flex-col flex-1 min-h-0">
          <div className="sticky top-0 z-10 bg-background py-2 flex justify-center border-b border-border">
            <TabsList className="h-10 w-fit">
              <TabsTrigger
                value="etapa"
                className="text-xs h-9 data-[state=active]:bg-yellow-500 data-[state=active]:text-black"
              >
                Dados da {nextStatus ? `próxima etapa: ${nextStatus.label}` : "etapa"}
              </TabsTrigger>
              <TabsTrigger
                value="geral"
                className="text-xs h-9 data-[state=active]:bg-yellow-500 data-[state=active]:text-black"
              >
                Informações gerais
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="etapa" className="flex-1 overflow-y-auto px-1 pt-3">
            {proximaEtapaId ? (
              <DynamicFormBuilder
                entidadeTipo="won"
                statusId={proximaEtapaId}
                entityId={won.id}
              />
            ) : (
              <div className="text-sm text-muted-foreground italic py-8 text-center">
                Não há próxima etapa configurada para este status.
              </div>
            )}
          </TabsContent>

          <TabsContent value="geral" className="flex-1 overflow-y-auto px-1 pt-3 space-y-4">
            {/* Pagamentos */}
            <CollapsibleSection
              title="Pagamentos"
              badge={
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  {(pagamentos ?? []).filter((p) => !p.deletado).length}
                </Badge>
              }
            >
              {loadingPag ? (
                <Skeleton className="h-20 w-full" />
              ) : (pagamentos ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">Nenhum pagamento registrado.</p>
              ) : (
                <div className="space-y-2">
                  {(pagamentos ?? []).map((pag) => (
                    <div
                      key={pag.id}
                      className={`border rounded-lg p-3 text-sm space-y-1 ${pag.deletado ? "opacity-50 bg-destructive/5" : ""}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-medium capitalize">{pag.forma_pagamento}</span>
                          <span className="font-semibold">{currencyFmt.format(pag.valor)}</span>
                          {pag.parcelas && pag.parcelas > 1 && (
                            <span className="text-muted-foreground">{pag.parcelas}x</span>
                          )}
                          {pag.sinal && (
                            <Badge variant="secondary" className="text-[10px]">
                              Sinal
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {pag.deletado ? (
                            <Badge variant="destructive" className="text-[10px]">
                              Cancelado
                            </Badge>
                          ) : (
                            <>
                              {pag.pago ? (
                                <Badge
                                  className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                  variant="outline"
                                >
                                  Pago
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px]">
                                  Pendente
                                </Badge>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title="Anexar comprovante"
                                onClick={() => handleUploadComprovante(pag)}
                              >
                                <Upload className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                title="Cancelar pagamento"
                                onClick={() => setCancelPagId(pag.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {pag.link_gerado && <span>Link: {pag.link_gerado}</span>}
                        {pag.comprovante_url && (
                          <a
                            href={pag.comprovante_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" /> Comprovante
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CollapsibleSection>

            {/* Dados da Venda */}
            <CollapsibleSection title="Dados da venda" defaultOpen={false}>
              <div className="grid grid-cols-2 gap-4">
                <InfoField label="Tem radar" value={cliente?.tem_radar ? "Sim" : "Não"} />
                <InfoField
                  label="Fechou na chamada"
                  value={won.fechou_na_chamada ? "Sim" : "Não"}
                  onEdit={() =>
                    setEditModal({
                      label: "Fechou na chamada",
                      field: "fechou_na_chamada",
                      type: "boolean",
                      value: String(won.fechou_na_chamada),
                    })
                  }
                />
              </div>
            </CollapsibleSection>

            {/* Dados de Faturamento */}
            <CollapsibleSection title="Dados de faturamento" defaultOpen={false}>
              {cliente ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <InfoField label="Nome completo" value={cliente.nome_completo} />
                  <InfoField label="CPF" value={cliente.cpf} />
                  <InfoField label="CNPJ" value={cliente.cnpj} />
                  <InfoField label="Email" value={cliente.email} />
                  <InfoField label="Telefone" value={cliente.telefone} />
                  <InfoField label="Endereço" value={cliente.endereco} />
                  <InfoField label="Cidade" value={cliente.cidade} />
                  <InfoField label="Estado" value={cliente.estado} />
                  <InfoField label="CEP" value={cliente.cep} />
                  <InfoField label="Empresa" value={cliente.empresa} />
                  <InfoField label="Cargo" value={cliente.cargo_empresa} />
                  <InfoField label="Projeto" value={cliente.projeto} />
                  <InfoField label="Sexo" value={cliente.sexo} />
                  <InfoField label="Data de nascimento" value={cliente.data_nascimento} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-2">Nenhum dado de faturamento encontrado.</p>
              )}
            </CollapsibleSection>

            {/* Perfil do Cliente */}
            <CollapsibleSection title="Perfil do cliente" defaultOpen={false}>
              {perfil ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <InfoField label="Personalidade" value={perfil.personalidade} />
                  <InfoField label="Comunicação" value={perfil.comunicacao} />
                  <InfoField label="Motivação" value={perfil.motivacao} />
                  <InfoField label="Gatilhos" value={perfil.gatilhos} />
                  <InfoField label="Dúvidas" value={perfil.duvidas} />
                  <InfoField label="Objeções" value={perfil.objecoes} />
                  <InfoField label="Pontos de conexão" value={perfil.pontos_conexao} />
                  <InfoField label="Concorrentes" value={perfil.concorrentes} />
                  <InfoField label="Expectativas" value={perfil.expectativas} />
                  <InfoField label="Já importou" value={perfil.ja_importou} />
                  <InfoField label="Pesquisou serviços" value={perfil.pesquisou_servicos} />
                  <InfoField label="Cargo" value={perfil.cargo_empresa} />
                  <InfoField label="Valor investimento" value={perfil.valor_investimento} />
                  <InfoField label="Ramo de atuação" value={perfil.ramo_atuacao} />
                  <InfoField label="Perfil do negócio" value={perfil.perfil_negocio} />
                  <InfoField label="BANT - Budget" value={perfil.bant_budget} />
                  <InfoField label="BANT - Authority" value={perfil.bant_authority} />
                  <InfoField label="BANT - Need" value={perfil.bant_need} />
                  <InfoField label="BANT - Timing" value={perfil.bant_timing} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-2">Nenhum perfil encontrado.</p>
              )}
            </CollapsibleSection>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Field Modal */}
      {editModal && (
        <EditFieldModal
          open={!!editModal}
          onClose={() => setEditModal(null)}
          label={editModal.label}
          fieldType={editModal.type}
          currentValue={editModal.value}
          options={editModal.options}
          onSave={async (value) => {
            await updateField.mutateAsync({ field: editModal.field, value });
          }}
        />
      )}

      {/* Cancel Won Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar venda</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja cancelar esta venda? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelWon}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirmar cancelamento
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Pagamento Dialog */}
      <AlertDialog open={!!cancelPagId} onOpenChange={(o) => !o && setCancelPagId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar pagamento</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja cancelar este pagamento?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (cancelPagId) softDeletePag.mutate(cancelPagId);
                setCancelPagId(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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
          entidadeTipo="won"
          entityId={wonId}
          statusId={missingFields.statusId}
          statusLabel={missingFields.statusLabel}
          onComplete={() => updateStatus.mutate(missingFields.statusId)}
        />
      )}
    </div>
  );
}
