import PermissaoSection from "@/components/configuracoes/PermissaoSection";

export default function ConfiguracoesPermissoesLeads() {
  return (
    <div className="space-y-3">
      <PermissaoSection
        title="Permitir usuários criarem leads"
        permissao="lead.criar"
        descricao="Define quem pode criar novos leads no sistema."
      />
      <PermissaoSection
        title="Permitir usuários atualizarem leads"
        permissao="lead.editar"
        descricao="Define quem pode editar informações de leads existentes."
      />
      <PermissaoSection
        title="Permitir usuários deletarem leads"
        permissao="lead.deletar"
        descricao="Define quem pode remover leads do sistema."
      />
      <PermissaoSection
        title="Quais leads os usuários poderão ver"
        permissao="lead.ver"
        descricao="Define quais leads são visíveis para cada usuário ou grupo."
      />
    </div>
  );
}
