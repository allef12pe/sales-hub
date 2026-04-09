import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import PermissaoSection from "@/components/configuracoes/PermissaoSection";
import PermissaoEditorView from "@/components/configuracoes/PermissaoEditorView";

export default function ConfiguracoesPermissoesLeads() {
  const navigate = useNavigate();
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

  const handleEdit = (permissao: string, title: string) => setEditing({ permissao, title });

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Permissões", onClick: () => navigate("/configuracoes/permissoes") },
          { label: "Leads" },
        ]}
        onBack={() => navigate("/configuracoes/permissoes")}
      />
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 mt-3">
        <PermissaoSection
          title="Permitir usuários criarem leads"
          permissao="lead.criar"
          descricao="Define quem pode criar novos leads no sistema."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir usuários atualizarem leads"
          permissao="lead.editar"
          descricao="Define quem pode editar informações de leads existentes."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir usuários deletarem leads"
          permissao="lead.deletar"
          descricao="Define quem pode remover leads do sistema."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Quais leads os usuários poderão ver"
          permissao="lead.ver"
          descricao="Define quais leads são visíveis para cada usuário ou grupo."
          onEditPermissions={handleEdit}
        />
      </div>
    </div>
  );
}
