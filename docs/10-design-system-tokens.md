# Design System e Direcao Visual do MR. WICK OS

## 1. Direcao de Arte "Neo-Atelier Playful"

O Design System do **MR. WICK OS** adota o preset **Playful** (`ui-design-system`) unido a identidade real da Mr. WICK (`public/brand/mr-wick-mark.png`). Em vez de paineis escuros genericos, o sistema utiliza papel algodao quente (`#F6F4EE`), tinta verde-carvao (`#16211A`), bordas tateis de `1.5px` com sombras solidas deslocadas e blocos no verde oficial da marca (`#083A18`).

### Personas Atendidas (UX Research)
1. **Consultora de Vendas no Balcao (Tablet):** leitura clara sob iluminacao forte da loja, alvos touch de 44px a 56px (Lei de Fitts) e cadastro completo de 1 a 10 itens em menos de 90 segundos.
2. **Mestre Alfaiate / Recebimento (Celular ou Tablet):** leitura instantanea via QR Code (`/os/[code]`) e confirmacao da Via 3 com baixo esforco visual.
3. **Auditora Comercial (08h00) e Financeiro (Desktop):** escaneamento rapido de desvios por meio da Gestao por Excecao (Lei de Miller: no maximo 4 grupos criticos lado a lado) e checklists binarios da Trava Tripla.
4. **Impressao Fisica A4:** isolamento completo via `@media print` garantindo papel branco puro (`#FFFFFF`) e tinta escura (`#1C1917`), preservando integralmente as 3 Vias aprovadas.

## 2. Tokens de Cor (WCAG AA/AAA)

| Token CSS | Valor | Uso | Contraste |
|---|---|---|---|
| `--bg-canvas` | `#F6F4EE` | Fundo papel algodao quente | Base |
| `--bg-surface` | `#FFFFFF` | Cards e containers principais | Elevacao 1 |
| `--bg-cream` | `#EDE8DC` | Paineis secundarios e cabecalhos de tabela | Elevacao 2 |
| `--brand-forest` | `#083A18` | Verde oficial do monograma Mr. WICK | Marca |
| `--accent-pistachio` | `#D9F25C` | Destaques playful, badges ativos, selo OS | > 12:1 com `#16211A` |
| `--ink-primary` | `#16211A` | Textos principais e bordas tateis | > 14:1 em `#F6F4EE` |
| `--ink-secondary` | `#516056` | Subtitulos, labels e metadados | > 5.8:1 em `#F6F4EE` |

## 3. Tipografia (Preset Playful)

- **Display / Titulos:** `Bricolage Grotesque` (pesos 500 a 800), com curvas expressivas e personalidade humana.
- **Corpo / UI:** `Poppins` (pesos 400 a 700), conforme preset `playful` do `ui-design-system`.
- **Codigos, KPIs e Medidas:** `Source Code Pro` (com `tabular-nums`), conforme preset `playful` do `ui-design-system`.
- **Impressao A4:** `Playfair Display` preservada nos cabecalhos das Vias impressas.

## 4. Micro-interacoes e Leis de Usabilidade

- **Doherty Threshold:** feedback fisico imediato ao clicar (deslocamento de `1px` sobre sombra solida em `120ms` ease-out).
- **Hick's Law:** uma acao dominante em `btn-forest` por card/fluxo; acoes secundarias em `btn-paper`.
- **Accessibility:** suporte a `prefers-reduced-motion`, foco visivel em `#083A18`, contraste >= 4.5:1 e alvos touch >= 44px.
