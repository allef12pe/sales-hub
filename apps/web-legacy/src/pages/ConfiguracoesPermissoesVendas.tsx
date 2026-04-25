import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import PermissaoSection from "@/components/configuracoes/PermissaoSection";
import PermissaoEditorView from "@/components/configuracoes/PermissaoEditorView";

export default function ConfiguracoesPermissoesVendas() {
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
          { label: "Vendas" },
        ]}
        onBack={() => navigate("/configuracoes/permissoes")}
      />
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 mt-3">
        <PermissaoSection
          title="Permitir criar vendas"
          permissao="venda.criar"
          descricao="Define quem pode registrar novas vendas no sistema."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir editar vendas"
          permissao="venda.editar"
          descricao="Define quem pode alterar dados editáveis da venda e visualizar seus pagamentos."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir deletar vendas"
          permissao="venda.deletar"
          descricao="Define quem pode cancelar vendas já registradas."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir validar pagamentos"
          permissao="pagamento.validar"
          descricao="Define quem pode marcar pagamento como pago, validado e preencher o motivo da validação."
          onEditPermissions={handleEdit}
        />
        <PermissaoSection
          title="Permitir deletar pagamentos"
          permissao="pagamento.deletar"
          descricao="Define quem pode cancelar pagamentos lançados na venda."
          onEditPermissions={handleEdit}
        />
      </div>
    </div>
  );
}