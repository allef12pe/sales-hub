# Runbook T-SEC-00 — Rotação de chaves Supabase expostas

**Severidade:** 🔴 Crítica — `.env` com `VITE_SUPABASE_PUBLISHABLE_KEY` foi commitado no repo.

**Tempo estimado:** 20 min (dashboard) + 10 min (limpeza git)

**Executor:** você (ações no dashboard Supabase não podem ser automatizadas).

---

## Pré-requisitos

- Acesso admin ao projeto Supabase
- Acesso de push ao repositório
- Backup recente do Supabase confirmado (Team plan → PITR ativo)

---

## Passo 1 — Confirmar o escopo do vazamento

1. Abrir o `.env` no repo:
   ```bash
   git show HEAD:.env
   ```
2. Listar variáveis sensíveis. Para cada uma, decidir:
   - `VITE_SUPABASE_URL` → **não é segredo** (é pública por natureza), não precisa rotar
   - `VITE_SUPABASE_PUBLISHABLE_KEY` (= `anon key`) → **rotar** por precaução
   - Se houver `SUPABASE_SERVICE_ROLE_KEY` → **rotar imediato** (crítico)

## Passo 2 — Rodar gitleaks para garantir que não sobrou mais nada

```bash
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest detect --source /repo --verbose
```

Anotar qualquer outro segredo encontrado e rotar junto.

## Passo 3 — Rotar no Supabase Dashboard

1. Acessar [supabase.com/dashboard](https://supabase.com/dashboard) → projeto → **Settings → API**
2. Na seção **Project API keys**:
   - Clicar **Reset anon key** → confirmar. Copiar nova chave.
   - Clicar **Reset service_role key** → confirmar. Copiar nova chave.
3. Em **Settings → Auth → URL Configuration**: confirmar que `Site URL` e `Redirect URLs` estão corretos (não mexer agora, só verificar).

## Passo 4 — Atualizar app legado imediatamente

Enquanto as chaves antigas estão invalidadas, o app atual cai. Ordem:

1. Atualizar secrets do Portainer (stack `sales-hub`):
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = nova anon key
2. Redeployar a stack.
3. Validar que `dash.metodo12p.com.br` carrega e login funciona.

## Passo 5 — Higienizar `.env` no repo

```bash
# 1. Remover do working tree
git rm --cached .env
echo ".env" >> .gitignore   # já deve estar, confirmar
git add .gitignore
git commit -m "chore: remove .env from tracking"

# 2. Criar .env.example sem segredos
cat > .env.example <<'EOF'
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
EOF
git add .env.example
git commit -m "chore: add .env.example"
```

## Passo 6 — Remover `.env` do histórico git

⚠️ **Reescreve história.** Coordenar com o outro dev antes (ou fazer enquanto ele está ausente).

```bash
# Instalar git-filter-repo (uma vez)
pip install git-filter-repo

# Backup do repo antes (segurança)
cd ..
cp -r Sales-Hub Sales-Hub-backup-$(date +%Y%m%d)
cd Sales-Hub

# Remover .env de todo o histórico
git filter-repo --path .env --invert-paths --force

# Force push
git push --force-with-lease origin main
```

**Avisar o outro dev:** ele precisa fazer `git fetch && git reset --hard origin/main` no clone dele.

## Passo 7 — Auditoria final

- [ ] Gitleaks limpo: `gitleaks detect` retorna zero issues
- [ ] Supabase dashboard: chaves antigas marcadas como revogadas
- [ ] App legado em produção funcionando com chaves novas
- [ ] `.env` não aparece em `git log --all -- .env` (só se realmente quiser limpar o histórico; senão aceitar risco residual)
- [ ] `.env.example` commitado
- [ ] Backup Supabase confirmado em Dashboard → Database → Backups (Team plan: daily + PITR)

---

## Rollback

Se algo der errado no Passo 6 (filter-repo):
```bash
cd ../Sales-Hub-backup-<data>
# usar este clone como fonte de verdade
```

Se Passo 4 quebrar produção: voltar chaves antigas NÃO é opção (estão revogadas). Solução: corrigir secrets no Portainer e redeployar.

---

## Registro da execução

Preencher após executar:

- Data/hora:
- Executor:
- Chaves rotacionadas: [ ] anon [ ] service_role [ ] outros:
- Gitleaks: [ ] limpo
- Histórico limpo: [ ] sim [ ] aceito risco residual
- Incidentes durante execução:
