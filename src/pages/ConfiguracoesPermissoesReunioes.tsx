import PermissaoSection from "@/components/configuracoes/PermissaoSection";

export default function ConfiguracoesPermissoesReunioes() {
  return (
    <div className="space-y-3">
      <PermissaoSection
        title="Permitir ver agenda que está marcando"
        permissao="agenda.ver"
        descricao="Define quem pode visualizar as agendas dos outros usuários."
      />
      <PermissaoSection
        title="Permitir marcar reunião"
        permissao="reuniao.marcar"
        descricao="Define quem pode agendar novas reuniões."
      />
      <PermissaoSection
        title="Permitir cancelar reunião"
        permissao="reuniao.cancelar"
        descricao="Define quem pode cancelar reuniões existentes."
      />
      <PermissaoSection
        title="Permitir marcar reunião realizada"
        permissao="reuniao.confirmar"
        descricao="Define quem pode confirmar que uma reunião foi realizada."
      />
      <PermissaoSection
        title="Permitir marcar no-show na reunião"
        permissao="reuniao.noshow"
        descricao="Define quem pode marcar uma reunião como no-show."
      />
    </div>
  );
}
