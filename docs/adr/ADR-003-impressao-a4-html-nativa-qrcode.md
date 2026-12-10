# ADR-003: Motor de Impressao A4 HTML/CSS Nativo com QR Code SVG

* **Status:** Aceita
* **Data:** 2026-12-10
* **Contexto:** Emissao rapida das 3 Vias da OS, Etiqueta de Cabide e Romaneio em loja

## Contexto e Problema

O fluxo fisico da alfaiataria exige 4 documentos padronizados derivados de uma unica digitacao ("Digita 1 vez, imprime 3 Vias"): Via 1 (Cliente), Via 2 (Interno Loja), Via 3 (Costureira com marcacao de furo para arquivo fisico) e Etiqueta de Cabide, alem do Romaneio em lote (`ROM-XXXX`).

Gerar PDFs no servidor usando Headless Chrome (Puppeteer/Playwright) em ambiente serverless (Vercel Free Tier) consome muita memoria, aumenta o tempo de cold start, exige binarios pesados e frequentemente esbarra nos limites de tamanho de bundle serverless.

## Decisao

Construir o motor de impressao diretamente em **HTML/React + CSS `@page A4` e `@media print`**, combinando:
1. Componentes dedicados (`TailoringPrintTemplates.tsx`) fieis ao layout oficial Mr. WICK.
2. Geracao de **QR Code em SVG/DataURL** via pacote `qrcode` diretamente no cliente, apontando para `/os/[code]` para rastreio instantaneo por celular ou tablet.
3. Impressao imediata via `window.print()` (com suporte a impressao individual por via, conjunto completo das 3 Vias + Etiqueta ou salvamento em PDF pelo proprio navegador).

## Alternativas Consideradas

* **Puppeteer / Chromium em API Route:** descartado pelo peso do binario (>150 MB), latencia e incompatibilidade com limites do plano gratuito serverless.
* **Biblioteca PDF imperativa no servidor (`pdfkit` / `@react-pdf/renderer`):** descartada por exigir manutencao duplicada de layout separado do CSS Tailwind ja utilizado na aplicacao.

## Consequencias

* **Positivas:**
  * Latencia proxima de zero para abrir visualizacao e imprimir (nao depende de processamento pesado no servidor).
  * Custo zero de CPU/RAM serverless e zero dependencia de binarios nativos.
  * Facilidade de ajustar margens e tipografia usando CSS padrao.
* **Negativas e Mitigacoes:**
  * Pequenas variacoes de margem entre drivers de navegador; mitigado com regras explicitas `@page { size: A4; margin: ... }`, classes `print:hidden` no shell e orientacao de desativar cabecalhos/rodapes automaticos do navegador na janela de impressao.
