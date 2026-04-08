

# Corrigir Login Google no ambiente de desenvolvimento

## Problema
O Google OAuth funciona no preview (`id-preview--*.lovable.app`) mas não no editor (`*.lovableproject.com`) porque o Supabase está redirecionando o callback para outro domínio (`indicacao.metodo12p.com.br`).

## Solução (configuração manual no Supabase Dashboard)

Você precisa adicionar os domínios do Lovable na configuração de Redirect URLs do Supabase:

1. Acesse **Authentication > URL Configuration** no Supabase Dashboard
2. Em **Site URL**, confirme que está configurada corretamente
3. Em **Redirect URLs**, adicione TODAS estas URLs:
   - `https://cf2eb086-70aa-4358-b78c-ca8158c85692.lovableproject.com/**`
   - `https://id-preview--cf2eb086-70aa-4358-b78c-ca8158c85692.lovable.app/**`
4. Salve as alterações

Nenhuma mudança de código é necessária — o `redirectTo: window.location.origin` já está correto.

## Arquivos alterados
Nenhum — é apenas configuração no dashboard.

