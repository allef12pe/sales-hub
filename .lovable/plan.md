

## Mudar fluxo de upload: defer até o Salvar

### Comportamento atual (errado)
Ao selecionar arquivo no `FileUploadField`, ele já sobe pro Storage e persiste imediatamente via `onPersistField`. Isso está causando complicações (validação obrigatória disparando, persistência parcial, etc).

### Comportamento desejado
1. Usuário clica "Anexar comprovante" → seleciona arquivo
2. Arquivo fica **pendente em memória** (igual `<input type="file">` nativo): mostra nome do arquivo + botão remover, sem upload
3. Usuário clica **"Salvar"** no formulário
4. `handleSave` detecta arquivos pendentes → faz upload para o Storage → pega URL → coloca a URL no payload do campo (`link_comprovante`) → chama `save_etapa_dados` normalmente

### Mudanças

**`src/components/shared/FileUploadField.tsx`**
- Adicionar prop `mode?: "immediate" | "deferred"` (default `"deferred"`)
- Em modo `deferred`:
  - Não chama `useFileUpload.upload()` ao selecionar
  - Guarda o `File` em estado local e expõe via callback `onFileSelected(file: File | null)`
  - `value` continua sendo a URL já salva (quando existe); se houver `File` pendente, mostra nome do arquivo + remover, sem link
- Em modo `immediate`: comportamento atual preservado (não usar por padrão)

**`src/components/shared/EntityListRenderer.tsx` (`CardCollectionItem`)**
- Remover chamada `onPersistField` do upload
- Manter `File` pendente por registro num map controlado pelo pai (`pendingFiles[regIdx][fieldCode] = File`)
- Passar callback `onPendingFileChange(idx, fieldCode, file)` que sobe o estado pro `DynamicFormBuilder`
- Botão de remover limpa o pendente OU limpa a URL existente conforme o caso

**`src/components/shared/DynamicFormBuilder.tsx`**
- Estado novo: `pendingUploads: Record<string, Record<number, Record<string, File>>>` (groupCode → idx → fieldCode → File)
- Novo handler `handlePendingFile(groupCode, idx, fieldCode, file | null)`
- Em `handleSave`, **antes** da validação de obrigatórios:
  1. Para cada arquivo pendente, fazer upload via `useFileUpload`
  2. Substituir o valor do campo no payload pela URL retornada
  3. Se algum upload falhar, abortar com toast de erro
- Validação de obrigatórios passa a considerar URL recém-resolvida + arquivo pendente como "preenchido"
- Remover qualquer chamada de `onPersistField` que dispare por upload — `onPersistField` segue existindo só para casos não-arquivo (se houver) ou pode ser removido

**Sem mudanças no banco** — a RPC `save_etapa_dados` já recebe URL no payload e grava em `link_comprovante` corretamente.

### Validação dos campos boolean (`pago`, `validado`)
Fora do escopo dessa mudança — fica para depois. O foco aqui é só corrigir o fluxo do upload.

### Arquivos alterados
| Arquivo | Mudança |
|---|---|
| `src/components/shared/FileUploadField.tsx` | Novo modo `deferred` com `File` em memória e callback `onFileSelected` |
| `src/components/shared/EntityListRenderer.tsx` | Propagar pendentes para o pai, remover `onPersistField` do upload |
| `src/components/shared/DynamicFormBuilder.tsx` | Estado de pendentes; upload em `handleSave` antes de chamar a RPC |

