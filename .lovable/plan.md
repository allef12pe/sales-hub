

# Plano: Página de Histórico de Indicações + Dropdown no botão de histórico

## Resumo
Criar a página `/reuniao-realizada/history-indicacao` adaptada do projeto RR e transformar o botão "Histórico" em um dropdown com duas opções.

## Arquivos a criar (1)

### `src/pages/ReuniaoRealizadaHistoryIndicacao.tsx`
- Copia de `HistoryIndicacao.tsx` do projeto RR
- Substituir `useCloserAuthContext()` por `useAuth()` do Hub
- `sdr.nutshellId` → `user?.nutshellId`
- Remover wrapper `min-h-screen` (já dentro do AppLayout)
- Usar mesma estrutura flex-1 overflow-auto das outras páginas
- RPC `get_referral_history_by_closer` permanece inalterada (já existe no DB)

## Arquivos a editar (2)

### `src/App.tsx`
- Importar `ReuniaoRealizadaHistoryIndicacao`
- Adicionar rota: `<Route path="/reuniao-realizada/history-indicacao" element={<ReuniaoRealizadaHistoryIndicacao />} />`

### `src/pages/ReuniaoRealizada.tsx` (linhas 553-559)
- Substituir o `<button>` simples por um `DropdownMenu` (shadcn) com duas opções:
  - "Histórico de RRs" → navega para `/reuniao-realizada/history`
  - "Histórico de Indicações" → navega para `/reuniao-realizada/history-indicacao`
- Importar `DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem` de `@/components/ui/dropdown-menu`
- Manter o mesmo estilo visual do botão atual como trigger

## Total: 1 arquivo novo + 2 edições pontuais

