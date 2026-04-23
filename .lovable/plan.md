
## Adicionar a página de atividades administrativas em Configurações

### O que será criado
Vou adicionar uma nova página em:

- URL: `/configuracoes/atividades-administrativas`
- visível apenas para admin
- integrada à árvore da aba Configurações

Essa página terá uma tabela com 4 colunas, seguindo o formato que você descreveu:

1. Título
2. Descrição
3. Parâmetros
4. Botão de executar

### Primeira atividade da lista
Será cadastrada inicialmente uma atividade:

- Título: `Corrige Bant`
- Descrição: texto explicando que a rotina corrige a quantidade de BANTs de um dia específico, buscando activities no Nutshell que ainda não estão refletidas nos registros e considerando leads deletadas
- Parâmetro: seletor de data com calendário
- Ação: botão `Executar`

Como você definiu “só interface” nesta primeira versão, o botão não chamará integração real ainda. Ele ficará preparado com estado visual coerente, mas sem disparar processamento de backend.

---

## Como vou encaixar na estrutura atual

### 1) Nova rota em `App.tsx`
Vou registrar a rota aninhada dentro de Configurações:

- `path="atividades-administrativas"`

Ela ficará ao lado das rotas já existentes como perfil, permissões e administração.

### 2) Nova entrada no menu lateral de Configurações
Vou adicionar um item novo no painel secundário de Configurações em `AppSidebar.tsx`:

- label: `Atividades administrativas`
- destino: `/configuracoes/atividades-administrativas`

Como você definiu acesso “Apenas admin”, esse item aparecerá somente para admin.

### 3) Nova página dedicada
Vou criar uma nova página, seguindo o padrão visual das telas administrativas atuais:

- header com `SubviewHeader`
- breadcrumb:
  - `Configurações`
  - `Atividades administrativas`
- container com scroll e espaçamento já usados nas demais páginas da área

---

## Estrutura visual da página

### Cabeçalho
A página terá:
- título via breadcrumb
- navegação de volta para `/configuracoes`

### Conteúdo
A área principal terá uma tabela com 4 colunas:

- `Título`
- `Descrição`
- `Parâmetros`
- `Executar`

### Linha da atividade “Corrige Bant”
Na linha dessa atividade:

- coluna 1: `Corrige Bant`
- coluna 2: descrição funcional em PT-BR
- coluna 3: datepicker com calendário Shadcn
- coluna 4: botão `Executar`

---

## Comportamento do parâmetro de data

### Datepicker
Vou usar o padrão Shadcn já compatível com o projeto, com `Calendar` dentro de `Popover`.

### Formato
A data selecionada será exibida e normalizada no formato:

- `dd-MM-yyyy`

Isso cobre o formato que você pediu (`dd-mm-aaaa`) em notação de interface/saída.

### Detalhe técnico importante
Vou garantir o wrapper do calendário com `pointer-events-auto`, para o calendário funcionar corretamente dentro do popover/dialog, conforme a recomendação de uso já fornecida para este projeto.

---

## Comportamento do botão “Executar”

Nesta primeira versão:
- o botão ficará funcional apenas no nível de interface
- ele validará se uma data foi escolhida
- se não houver data, exibirá feedback amigável
- se houver data, exibirá feedback visual de ação simulada/preparada

Sem integração real com Edge Function ou RPC por enquanto.

Isso deixa a tela pronta para a próxima etapa, quando você quiser conectar a rotina real de correção de BANT.

---

## Arquivos que serão ajustados

### Rotas
- `src/App.tsx`

### Navegação
- `src/components/AppSidebar.tsx`

### Nova página
- `src/pages/ConfiguracoesAtividadesAdministrativas.tsx`

### Possível apoio de UI
Se necessário, apenas reaproveitando componentes existentes:
- `src/components/ui/table.tsx`
- `src/components/ui/button.tsx`
- `src/components/ui/calendar.tsx`
- `src/components/ui/popover.tsx`

Sem criar arquitetura paralela.

---

## Padrões que vou seguir
- Tudo em Português (PT-BR)
- Visual consistente com a área de Configurações
- Sem overengineering
- Sem backend novo nesta etapa
- Sem inventar fluxo específico fora dos componentes existentes
- Somente admin vê e acessa a página

---

## Resultado esperado
Ao finalizar:

- existirá a rota `/configuracoes/atividades-administrativas`
- ela aparecerá no menu de Configurações apenas para admin
- a página abrirá com uma tabela de atividades administrativas
- a atividade `Corrige Bant` já estará listada
- haverá um calendário para selecionar a data
- o botão `Executar` funcionará apenas como interface, preparado para integração futura
