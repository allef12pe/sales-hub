"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { FunilStatusTab, type StatusItem } from "@/features/configuracoes/components/funil-status-tab";
import {
  useLeadStatuses,
  useCreateLeadStatus,
  useUpdateLeadStatus,
  useDeleteLeadStatus,
  useReorderLeadStatuses,
  useReuniaoStatuses,
  useCreateReuniaoStatus,
  useUpdateReuniaoStatus,
  useDeleteReuniaoStatus,
  useReorderReuniaoStatuses,
  useWonStatuses,
  useCreateWonStatus,
  useUpdateWonStatus,
  useDeleteWonStatus,
  useReorderWonStatuses,
} from "@/features/configuracoes/hooks/use-funil";

// ── Lead Status Tab ───────────────────────────────────────────────────────────

function LeadStatusTab() {
  const { data, isLoading } = useLeadStatuses();
  const create = useCreateLeadStatus();
  const update = useUpdateLeadStatus();
  const remove = useDeleteLeadStatus();
  const reorder = useReorderLeadStatuses();

  const items: StatusItem[] = (data?.data ?? []).map((s) => ({
    id: s.id,
    label: s.status,
    ordem: s.ordem,
  }));

  return (
    <FunilStatusTab
      items={items}
      isLoading={isLoading}
      labelPlaceholder="Ex: Qualificado"
      onCreate={(nome) => create.mutateAsync({ nome })}
      onUpdate={(id, nome) => update.mutateAsync({ id, nome })}
      onDelete={(id) => remove.mutateAsync(id)}
      onReorder={(ids) => reorder.mutateAsync(ids)}
    />
  );
}

// ── Reuniao Status Tab ────────────────────────────────────────────────────────

function ReuniaoStatusTab() {
  const { data, isLoading } = useReuniaoStatuses();
  const create = useCreateReuniaoStatus();
  const update = useUpdateReuniaoStatus();
  const remove = useDeleteReuniaoStatus();
  const reorder = useReorderReuniaoStatuses();

  const items: StatusItem[] = (data?.data ?? []).map((s) => ({
    id: s.id,
    label: s.label,
    ordem: s.ordem,
  }));

  return (
    <FunilStatusTab
      items={items}
      isLoading={isLoading}
      labelPlaceholder="Ex: Realizada"
      onCreate={(label) => create.mutateAsync({ label })}
      onUpdate={(id, label) => update.mutateAsync({ id, label })}
      onDelete={(id) => remove.mutateAsync(id)}
      onReorder={(ids) => reorder.mutateAsync(ids)}
    />
  );
}

// ── Won Status Tab ────────────────────────────────────────────────────────────

function WonStatusTab() {
  const { data, isLoading } = useWonStatuses();
  const create = useCreateWonStatus();
  const update = useUpdateWonStatus();
  const remove = useDeleteWonStatus();
  const reorder = useReorderWonStatuses();

  const items: StatusItem[] = (data?.data ?? []).map((s) => ({
    id: s.id,
    label: s.nome,
    ordem: s.ordem,
  }));

  return (
    <FunilStatusTab
      items={items}
      isLoading={isLoading}
      labelPlaceholder="Ex: Fechado"
      onCreate={(nome) => create.mutateAsync({ nome })}
      onUpdate={(id, nome) => update.mutateAsync({ id, nome })}
      onDelete={(id) => remove.mutateAsync(id)}
      onReorder={(ids) => reorder.mutateAsync(ids)}
    />
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AdminFunilPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Configuração do Funil</h2>
        <p className="text-sm text-muted-foreground">
          Gerencie os status de leads, reuniões e vendas. Arraste para reordenar.
        </p>
      </div>
      <Tabs defaultValue="leads">
        <TabsList>
          <TabsTrigger value="leads">Status de Lead</TabsTrigger>
          <TabsTrigger value="reunioes">Status de Reunião</TabsTrigger>
          <TabsTrigger value="wons">Status de Venda</TabsTrigger>
        </TabsList>
        <TabsContent value="leads">
          <LeadStatusTab />
        </TabsContent>
        <TabsContent value="reunioes">
          <ReuniaoStatusTab />
        </TabsContent>
        <TabsContent value="wons">
          <WonStatusTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
