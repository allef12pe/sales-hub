

# Ajustes no Header do SDR Individual

## Mudanças

### 1. QuarterlyBar — cores dinâmicas
Alterar a lógica de cores do componente `QuarterlyBar`:
- **Barra de progresso**: branco se `< 100%`, verde se `= 100%`, amarelo se `> 100%`
- **Número atual** (ex: "42"): mesma lógica de cor (branco/verde/amarelo)
- **Número da meta** (ex: "/ 50"): sempre cinza (`text-muted-foreground`)
- Para `isInverse` (No-Show): inverter a lógica — verde se abaixo da meta, amarelo/vermelho se acima

### 2. Remover badge "Top Performer"
Remover o `<Badge>` com estrela e texto "Top Performer" do header do perfil.

### 3. Simplificar subtítulo
Trocar `{sdr.role} · {sdr.team}` por apenas `{sdr.role}` (ex: "SDR - Assistente 1"). Atualizar os mock data para refletir cargos mais descritivos.

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/pages/SdrIndividualDetail.tsx` | Alterar `QuarterlyBar` (cores), remover Top Performer badge, simplificar subtítulo, atualizar mock roles |

