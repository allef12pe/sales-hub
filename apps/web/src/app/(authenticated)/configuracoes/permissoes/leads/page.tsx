"use client";

import { useState } from "react";
import { PermissaoSection } from "@/features/configuracoes/components/permissao-section";
import { PermissaoEditorView } from "@/features/configuracoes/components/permissao-editor-view";

const PERMISSOES_LEADS = [
  {
    permissao: "lead.criar",
    title: "Permitir usuários criarem leads",
    descricao: "Define quem pode criar novos leads no sistema.",
  },
  {
    permissao: "lead.editar",
    title: "Permitir usuários atualizarem leads",
    descricao: "Define quem pode editar informações de leads existentes.",
  },
  {
    permissao: "lead.deletar",
    title: "Permitir usuários deletarem leads",
    descricao: "Define quem pode remover leads do sistema.",
  },
  {
    permissao: "lead.ver",
    title: "Quais leads os usuários poderão ver",
    descricao: "Define quais leads são visíveis para cada usuário ou grupo.",
  },
];

export default function PermissoesLeadsPage() {
  const [editing, setEditing] = useState<{ permissao: string; title: string } | null>(null);

  if (editing) {
    return (
      <PermissaoEditorView
        permissao={editing.permissao}
        title={editing.title}
        onBack={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Permissões de Leads</h2>
        <p className="text-sm text-muted-foreground">
          Configure quem pode criar, editar, remover e visualizar leads.
        </p>
      </div>
      <div className="space-y-3">
        {PERMISSOES_LEADS.map((p) => (
          <PermissaoSection
            key={p.permissao}
            title={p.title}
            permissao={p.permissao}
            descricao={p.descricao}
            onEdit={(permissao, title) => setEditing({ permissao, title })}
          />
        ))}
      </div>
    </div>
  );
}
