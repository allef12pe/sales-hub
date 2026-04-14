
# Plano: Ajustes no Lead Profile (concluído)

## Implementado

1. **Botão "Agendar Reunião"** — funcional com `preSelectedLead` e permissões
2. **Barra de etapas (chevron)** — exibe `lead_etapas` com clip-path estilo Nutshell, clicável com modal de confirmação
3. **Rota separada** — `/leads/:leadNumber` abre perfil diretamente
4. **RPCs** — `get_lead_etapas_ordered`, `update_lead_etapa`, `get_lead_detail` com `etapa_id`/`etapa_nome`
