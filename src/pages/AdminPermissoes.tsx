import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import PermissaoSection from "@/components/configuracoes/PermissaoSection";
import PermissaoEditorView from "@/components/configuracoes/PermissaoEditorView";

export default function AdminPermissoes() {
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
    <div className="flex flex-col h-full">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Permissões" },
          { label: "Administração" },
        ]}
        onBack={() => navigate("/configuracoes/permissoes")}
      />
      <div className="space-y-3 mt-3">
        <PermissaoSection
          title="Quem pode alterar permissões"
          permissao="admin.permissoes"
          descricao="Define quem pode modificar as configurações de permissões."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Quem pode acessar/editar a área de administração"
          permissao="admin.acesso"
          descricao="Define quem pode acessar e editar as configurações de administração."
          onEditPermissions={handleEdit}
        />
      </div>
    </div>
  );
}
