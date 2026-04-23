
## Conectar o botão “Executar” da atividade Corrige Bant ao webhook do n8n

### Objetivo
Atualizar a página `/configuracoes/atividades-administrativas` para que o botão `Executar` deixe de ser apenas visual e passe a chamar:

- `https://n8n.metodo12p.com.br/webhook-test/corrige-bant`

Enviando no body JSON:

- `date`: data selecionada pelo usuário no formato `yyyy-MM-dd`

---

## O que será alterado

### 1) Ajustar a lógica de execução em `ConfiguracoesAtividadesAdministrativas.tsx`
Vou substituir o fluxo atual baseado em `setTimeout` por uma chamada real via `fetch`, mantendo o comportamento desacoplado dentro da própria tela.

#### Comportamento novo do botão
- validar se o usuário escolheu uma data
- converter a data selecionada para:
  - exibição na UI: `dd-MM-yyyy`
  - envio no webhook: `yyyy-MM-dd`
- iniciar estado de loading
- disparar `POST` para o webhook
- enviar body JSON no formato:
```json
{
  "date": "2026-04-23"
}
```
- mostrar toast de sucesso quando a resposta voltar OK
- mostrar toast de erro quando houver falha HTTP ou erro de rede
- encerrar o estado de loading ao final

---

## Detalhe técnico da formatação

### Data exibida ao usuário
Continua como:
- `dd-MM-yyyy`

### Data enviada ao n8n
Será derivada da mesma `selectedDate`, usando `date-fns`, no formato:
- `yyyy-MM-dd`

Isso evita reaproveitar o texto visual da interface como payload e mantém a implementação limpa.

---

## Estrutura da chamada HTTP

### Requisição
- método: `POST`
- header:
  - `Content-Type: application/json`
- body:
```json
{
  "date": "yyyy-MM-dd"
}
```

### Tratamento da resposta
- se `response.ok` for falso, tratar como erro
- se `response.ok` for verdadeiro, exibir confirmação ao usuário

---

## Ajustes de copy na tela
Também vou atualizar o texto informativo do card inferior, porque a tela não será mais “apenas interface”.

### Antes
- informava que a execução era somente visual

### Depois
- passará a informar que a atividade envia a data selecionada para a rotina configurada

---

## Preservação dos padrões existentes
A implementação seguirá o padrão já usado no projeto para webhooks externos:

- uso de `fetch`
- `Content-Type: application/json`
- loading visual no botão
- feedback com toast em PT-BR
- sem criar camada paralela ou regra extra desnecessária

---

## Arquivo a ajustar
- `src/pages/ConfiguracoesAtividadesAdministrativas.tsx`

---

## Resultado esperado
Depois da implementação:

- o admin acessa `/configuracoes/atividades-administrativas`
- seleciona uma data no calendário
- clica em `Executar`
- a tela envia `POST` para o webhook do n8n
- o body contém:
```json
{
  "date": "yyyy-MM-dd"
}
```
- o usuário recebe feedback de sucesso ou erro na própria interface
- o restante da página continua simples e desacoplado

---

## Validação após implementar
Na execução, vou validar:

1. seleção da data funcionando normalmente no calendário
2. payload sendo montado com `yyyy-MM-dd`
3. botão entrando e saindo do estado de loading
4. toast de erro quando não houver data
5. toast de sucesso quando o webhook responder com sucesso
6. texto da tela coerente com o novo comportamento
