# Constitution — Sales Hub

Princípios não-negociáveis. Qualquer PR que violar precisa de ADR explícito aprovado.

## 1. Controle total antes do usuário
Erros, performance e segurança são detectados por nós (observability + testes + CI) antes de chegar ao usuário. "Funciona na minha máquina" não é entrega.

## 2. Separação front/back
Front não fala com o banco. Back é a única porta. Contratos compartilhados via `packages/contracts` (Zod).

## 3. Segurança em camadas
Nunca confiar em uma única defesa. RLS no Postgres + guards no Nest + validação no front.

## 4. Tipagem strict
`strict: true` + `noImplicitAny: true` + `strictNullChecks: true` em todos os `tsconfig.json`. Zero `any` novo sem comentário justificando.

## 5. Testes proporcionais ao risco
- Domínio financeiro / auth → unit + integração + E2E
- CRUD padrão → unit + 1 E2E happy path
- UI pura → visual/component quando fizer sentido

## 6. Migrations versionadas
Toda mudança de schema vai via migration no repo. Nada de alteração manual em produção.

## 7. Conventional Commits
`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`. Commits pequenos e atômicos.

## 8. Documentação viva
Decisões estruturais viram ADR em `agent/adr/`. Procedimentos viram runbook em `agent/runbooks/`.

## 9. Performance e custo explícitos
Queries N+1, imagens grandes, bundles inflados são bugs. Medir antes de otimizar, mas medir.

## 10. Reversibilidade
Todo deploy precisa de rollback simples (tag de imagem anterior). Feature flags para releases arriscados.
