"use client";

import { useState } from "react";
import { PermissaoSection } from "@/features/configuracoes/components/permissao-section";
import { PermissaoEditorView } from "@/features/configuracoes/components/permissao-editor-view";

const PERMISSOES_REUNIOES = [
  {
    permissao: "reuniao.criar",
    title: "Permitir usuários agendarem reuniões",
    descricao: "Define quem pode criar novos agendamentos.",
  },
  {
    permissao: "reuniao.editar",
    title: "Permitir usuários editarem reuniões",
    descricao: "Define quem pode alterar dados de reuniões existentes.",
  },
  {
    permissao: "reuniao.cancelar",
    title: "Permitir usuários cancelarem reuniões",
    descricao: "Define quem pode cancelar ou remover reuniões.",
  },
  {
    permissao: "reuniao.ver",
    title: "Quais reuniões os usuários poderão ver",
    descricao: "Define quais reuniões são visíveis para cada usuário ou grupo.",
  },
];

export default function PermissoesReunioesPage() {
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
        <h2 className="text-lg font-semibold">Permissões de Reuniões</h2>
        <p className="text-sm text-muted-foreground">
          Configure quem pode agendar, editar, cancelar e visualizar reuniões.
        </p>
      </div>
      <div className="space-y-3">
        {PERMISSOES_REUNIOES.map((p) => (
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
