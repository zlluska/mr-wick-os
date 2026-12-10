# 07. Estudo de Viabilidade e Arquitetura de Integracoes

Este estudo avalia os sistemas externos previstos no ecossistema **MR. WICK OS** (Fases 2 a 5), definindo fonte oficial de verdade (*Source of Truth*), estrategia de sincronizacao, riscos operacionais e custos estimados.

## 1. Matriz Consolidada de Integracoes

| Sistema Externo | Modulo Relacionado | Fonte Oficial de Verdade | Estrategia de Sync | Complexidade | Risco Principal |
| :- | :- | :- | :- | :- | :- |
| **Phibo ERP** | Estoque, Vendas, Fiscal | **Phibo ERP** (estoque fisico, NF-e, SKU) | Sync incremental via API/Webhook + conciliacao noturna | Alta | Limitacoes de API legada / rate limit |
| **Kommo CRM** | Comercial Online e CRM | **Kommo** (conversas/etapas de chat); **OS** (dados de cliente consolidados) | Webhooks de mudanca de etapa do lead + sync de cliente | Media | Duplicidade de contatos por telefone mal formatado |
| **Nuvemshop** | E-commerce | **Nuvemshop** (pedido web e frete); **ERP** (estoque) | Webhooks nativos (`order/paid`, `order/cancelled`) | Baixa/Media | Divergencia de saldo se venda fisica nao baixar rapido |
| **Stone** | Financeiro (POS Loja) | **Stone** (transacoes de cartao e taxas efetivas) | Conciliacao diaria (API Stone / extrato) | Media | Diferenca entre venda bruta ERP e liquido com taxa/antecipacao |
| **Mercado Pago** | Financeiro (Online/Pix) | **Mercado Pago** (status de pagamento e liquidacao) | Webhook IPN/Payment + conciliacao diaria | Baixa | Atrasos ou retries de webhook em picos |
| **WhatsApp Business API** | CRM, Alfaiataria, Jarvis | **MR. WICK OS** (gatilhos e historico de envio) | Fase 1: `wa.me` 1-clique; Fase 2+: Cloud API oficial (Meta) | Media | Bloqueio de numero por spam se enviar fora de templates |
| **Meta (Ads / Instagram)** | Marketing e Online | **Meta Business** (custo de campanha, impressoes, leads) | Leitura diaria via Marketing API | Media | Expiracao de tokens OAuth e mudancas de permissao Meta |
| **Google Drive** | Documentos e Backup | **Supabase Storage** (ativos operacionais); **Drive** (arquivo morto/contratos) | Backup/espelhamento semanal ou pasta de dossies | Baixa | Cota de armazenamento da conta Google |
| **Google Calendar** | Sob Medida, Noivos, Diretoria | **MR. WICK OS** (agenda de provas e entregas) | Push unidirecional/bidirecional via OAuth Service Account | Baixa | Conflito de edicao manual direta no calendario |
| **OpenAI API** | IA Jarvis | **MR. WICK OS** (dados transacionais locais) | Chamadas server-side sob demanda/cron com contexto anonimizado | Media | Custo por tokens e risco de alucinacao sem grounded context |

## 2. Detalhamento Tecnico por Grupo de Integracao

### Grupo A: ERP e E-commerce (Phibo ERP e Nuvemshop)
* **Phibo ERP:** atua como fonte oficial fiscal e de estoque mestre. O **MR. WICK OS** nao substitui a emissao fiscal (NF-e/NFC-e); ele consome vendas concluidas para vincular automaticamente OSs de ajustes, calcular PA/Ticket Medio e alertar divergencias de inventario.
  * *Contingencia:* caso a API do Phibo apresente restricoes de endpoint ou latencia, adotar importacao programada (CSV/webhook intermediario) com fila de reprocessamento idempotente.
* **Nuvemshop:** possui API REST bem documentada e webhooks confiaveis. Ao receber `order/paid`, o sistema cria ou atualiza o registro de pedido online e permite abrir uma OS de ajuste antes do despacho (ex.: barra de calca solicitada pelo cliente no checkout).

### Grupo B: Atendimento e CRM (Kommo CRM e WhatsApp Business API)
* **Fase 1 (Ja entregue):** o modulo de Alfaiataria adota **WhatsApp 1-Clique** (`https://wa.me/55...`), com custo zero de API, zero risco de banimento e registro auditado exato do momento em que a consultora disparou o aviso na Etapa 4.
* **Fase 2 e 3:** migracao opcional para **Meta WhatsApp Cloud API** usando exclusivamente *Message Templates* aprovados (aviso de peca pronta, lembrete de prova de noivo, pos-venda) e sincronizacao bidirecional com o **Kommo CRM** via telefone normalizado em formato `E.164` (`+5587...`).

### Grupo C: Pagamentos e Conciliacao (Stone e Mercado Pago)
* O **MR. WICK OS** cruza o valor registrado na venda (Phibo/Nuvemshop) com o valor liquido liquidado por **Stone** (maquininhas presenciais) e **Mercado Pago** (Pix/links online).
* Divergencias de taxa ou estornos nao conciliados disparam alertas automaticos no painel de **Gestao por Excecao** do perfil `FINANCE`.

### Grupo D: Produtividade e Marketing (Google Drive, Google Calendar e Meta)
* **Google Calendar:** agendamento automatico de provas para **Sob Medida e Noivos** e prazos criticos da Diretoria.
* **Google Drive:** exportacao automatica de relatorios mensais em PDF/CSV e copias de seguranca documentais.
* **Meta API:** coleta diaria de investimento em campanhas para cruzar CAC e ROI no modulo de Marketing (Fase 4).

### Grupo E: Inteligencia Artificial (OpenAI API / Jarvis)
* **Arquitetura Segura (Human-in-the-Loop):** o Jarvis nunca executa acoes financeiras, exclusoes ou envios automaticos a clientes sem confirmacao de um humano autenticado.
* **Sanitizacao de Contexto (LGPD):** antes de enviar metricas ou resumos para a OpenAI API, identificadores pessoais sensiveis (CPF, telefone completo, endereco residencial) sao removidos ou mascarados.
* **Uso Recomendado:** briefings diarios para `DIRECTOR`, classificacao de motivos de retrabalho e rascunhos de atendimento CRM.

## 3. Estimativa de Custos Mensais de APIs Externas

| Servico | Custo na Fase 1 | Custo Estimado em Producao (Fases 3 a 5) |
| :- | :- | :- |
| WhatsApp 1-Clique (`wa.me`) | **R$ 0,00** | Opcional: Cloud API paga por conversa iniciada pela empresa (aprox. US$ 0,06 por template utility/marketing) |
| Phibo ERP / Nuvemshop / Stone / Mercado Pago | Nao ativo | Incluso nos planos ja contratados pela operacao (sem custo adicional de conector proprio) |
| Kommo CRM | Nao ativo | Conforme licenca de assentos Kommo ja contratada |
| Google Drive / Calendar API | Nao ativo | **R$ 0,00** (dentro das cotas gratuitas do Google Workspace/Cloud) |
| OpenAI API (IA Jarvis) | Nao ativo | Estimado entre **US$ 10 e US$ 40 / mes** com modelos compactos (`gpt-4o-mini` / equivalentes) e cache de prompts |
