# Design System e Direcao Visual do MR. WICK OS

## 1. Direcao de Arte e Pesquisa UX

O Design System do **MR. WICK OS** une a autoridade editorial de alto contraste inspirada na referencia visual aprovada (tipografia geometrica condensada/apertada, superficies escuras profundas, acento luminoso cirurgico e CTAs em pilula) com o verde institucional do monograma oficial da Mr. WICK (`public/brand/mr-wick-mark.png`).

### Personas Atendidas (UX Research)
1. **Consultora de Vendas no Balcao (Tablet):** precisa cadastrar uma OS com 1 a 10 itens, medidas em cm e fotos em menos de 90 segundos. Aplicacao da Lei de Fitts: botoes e alvos touch com minimo de 44px a 56px de altura.
2. **Mestre Alfaiate / Recebimento (Celular ou Tablet):** leitura instantanea via QR Code (`/os/[code]`) e confirmacao da Via 3 com baixo esforco visual.
3. **Auditora Comercial (08h00) e Financeiro (Desktop):** escaneamento rapido de desvios por meio da Gestao por Excecao (Lei de Miller: no maximo 4 grupos criticos lado a lado) e checklists binarios da Trava Tripla.
4. **Impressao Fisica A4:** isolamento completo via `@media print` garantindo papel branco puro (`#FFFFFF`) e tinta escura (`#1C1917`), sem desperdicio de toner nem perda de fidelidade das 3 Vias aprovadas.

## 2. Tokens de Cor (WCAG AA/AAA)

| Token CSS | Valor | Uso | Contraste |
|---|---|---|---|
| `--bg-canvas` | `#0A0D0C` | Fundo principal da aplicacao | Base |
| `--bg-surface` | `#121715` | Cards e containers primarios | Elevacao 1 |
| `--bg-surface-elevated` | `#181F1C` | Teclado PIN, paineis de medidas | Elevacao 2 |
| `--brand-forest` | `#083A18` | Verde institucional do monograma Mr. WICK | Marca |
| `--accent-volt` | `#C6F135` | CTA primario, palavra-chave hero, indicadores ativos | > 14:1 com `#0A0D0C` |
| `--text-primary` | `#F4F6F4` | Titulos e dados principais | > 17:1 em `#0A0D0C` |
| `--text-secondary` | `#9CA8A1` | Subtitulos, labels, metadados | > 7:1 em `#0A0D0C` |
| `--status-success` | `#34D399` | CQ Aprovado, Auditoria OK, Liberado | AA+ |
| `--status-warning` | `#FBBF24` | No Atelie, Pendente | AA+ |
| `--status-danger` | `#F87171` | Atraso, Retrabalho, Bloqueio anti-autoauditoria | AA+ |

## 3. Tipografia

- **Display e UI Sans:** `Plus Jakarta Sans` (pesos 400 a 800) com tracking negativo (`-0.03em` a `-0.04em`) em titulos de impacto.
- **Numerais e Codigos:** `JetBrains Mono` com `font-variant-numeric: tabular-nums` para codigos (`OS-0001`, `ROM-0001`), KPIs e medidas (`cm`).
- **Impressao A4:** `Playfair Display` preservada nos cabecalhos das Vias impressas para manter o carater classico da papelaria fisica.

## 4. Micro-interacoes e Leis de Usabilidade

- **Doherty Threshold:** transicoes curtas (`150ms` ease-out) e feedback visual imediato ao toque (`active:scale-[0.98]`).
- **Hick's Law:** uma unica acao dominante em `btn-volt` por card ou fluxo principal; acoes secundarias em `btn-glass`.
- **Accessibility:** suporte completo a `prefers-reduced-motion`, foco visivel com anel `#C6F135`, contraste >= 4.5:1 e alvos touch >= 44px.
