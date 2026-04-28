"use client";

import { useState } from "react";
import { PermissaoSection } from "@/features/configuracoes/components/permissao-section";
import { PermissaoEditorView } from "@/features/configuracoes/components/permissao-editor-view";

const PERMISSOES_VENDAS = [
  {
    permissao: "venda.criar",
    title: "Permitir usuários registrarem vendas",
    descricao: "Define quem pode registrar novos wons (vendas fechadas).",
  },
  {
    permissao: "venda.editar",
    title: "Permitir usuários editarem vendas",
    descricao: "Define quem pode alterar informações de vendas existentes.",
  },
  {
    permissao: "venda.deletar",
    title: "Permitir usuários removerem vendas",
    descricao: "Define quem pode remover registros de venda do sistema.",
  },
  {
    permissao: "venda.ver",
    title: "Quais vendas os usuários poderão ver",
    descricao: "Define quais vendas são visíveis para cada usuário ou grupo.",
  },
];

export default function PermissoesVendasPage() {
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
        <h2 className="text-lg font-semibold">Permissões de Vendas</h2>
        <p className="text-sm text-muted-foreground">
          Configure quem pode registrar, editar, remover e visualizar vendas.
        </p>
      </div>
      <div className="space-y-3">
        {PERMISSOES_VENDAS.map((p) => (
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
