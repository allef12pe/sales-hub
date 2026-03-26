
# Melhorar Spinners dos Inputs Numéricos no Modal de Metas

## Problema
Os inputs `type="number"` exibem as setas nativas do browser (spinners) que ficam visualmente feias no tema dark.

## Solução
Esconder os spinners nativos via CSS global e adicionar botões customizados de incremento/decremento não vale a complexidade. A abordagem mais limpa: **esconder os spinners nativos via CSS** em `src/index.css`. Os usuários ainda podem digitar valores e usar scroll/teclado.

## Alterações

### `src/index.css`
Adicionar regra CSS para esconder spinners nativos de inputs numéricos:

```css
/* Hide number input spinners */
input[type="number"]::-webkit-outer-spin-button,
input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type="number"] {
  -moz-appearance: textfield;
}
```

Isso remove as setas em Chrome, Safari, Edge e Firefox, mantendo toda a funcionalidade de digitação.

## Arquivos
- **Editar**: `src/index.css`
