import { useState } from "react";
import PermissaoSection from "@/components/configuracoes/PermissaoSection";
import PermissaoEditorView from "@/components/configuracoes/PermissaoEditorView";

export default function ConfiguracoesPermissoesReunioes() {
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
    <div className="space-y-3">
      <PermissaoSection
        title="Permitir ver agenda que está marcando"
        permissao="agenda.ver"
        descricao="Define quem pode visualizar as agendas dos outros usuários."
        onEditPermissions={handleEdit}
      />
      <PermissaoSection
        title="Permitir marcar reunião"
        permissao="reuniao.marcar"
        descricao="Define quem pode agendar novas reuniões."
        onEditPermissions={handleEdit}
      />
      <PermissaoSection
        title="Permitir cancelar reunião"
        permissao="reuniao.cancelar"
        descricao="Define quem pode cancelar reuniões existentes."
        onEditPermissions={handleEdit}
      />
      <PermissaoSection
        title="Permitir marcar reunião realizada"
        permissao="reuniao.confirmar"
        descricao="Define quem pode confirmar que uma reunião foi realizada."
        onEditPermissions={handleEdit}
      />
      <PermissaoSection
        title="Permitir marcar no-show na reunião"
        permissao="reuniao.noshow"
        descricao="Define quem pode marcar uma reunião como no-show."
        onEditPermissions={handleEdit}
      />
      <PermissaoSection
        title="Quem pode receber reuniões"
        permissao="reuniao.receber"
        descricao="Define quais usuários podem ser designados como responsáveis por reuniões."
        onEditPermissions={handleEdit}
      />
    </div>
  );
}
