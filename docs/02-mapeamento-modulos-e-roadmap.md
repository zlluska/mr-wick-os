# 02. Mapeamento dos 17 Modulos e Roadmap de 5 Fases

## 1. Visao Macro do Ecossistema MR. WICK OS

O **MR. WICK OS** foi concebido para cobrir toda a operacao de uma operacao de alfaiataria e moda masculina de alto padrao em **17 modulos empresariais**, agrupados por afinidade operacional e implementados de forma incremental em **5 fases** para garantir adocao real da equipe sem sobrecarga.

## 2. Mapa Completo dos 17 Modulos Empresariais

| # | Modulo | Objetivo Central | Perfis Principais | Fase Prevista |
| :- | :- | :- | :- | :- |
| 1 | **Core e Governanca** | Unidades, departamentos, autenticacao hibrida, RBAC e `AuditLog` imutavel | Todos (`DIRECTOR` administra) | Fase 1 (Entregue) |
| 2 | **Alfaiataria e Ajustes** | OS de ajustes (1 a 10 itens), medidas em cm, fotos, impressao 3 Vias + Etiqueta, fluxo 5 etapas, Romaneio, Auditoria 08h00 e trava financeira | `SALES`, `AUDITOR_SALES`, `TAILOR`, `FINANCE`, `DIRECTOR` | Fase 1 (Entregue) |
| 3 | **Tarefas (Konclui)** | Checklists diarios de abertura, fechamento, limpeza, auditorias e rotinas por departamento com SLA | `OPERATIONS`, `SALES`, `DIRECTOR` | Fase 2 |
| 4 | **CAVABEM** | Registro e auditoria do metodo consultivo de venda em 7 passos e aderencia por vendedora | `SALES`, `AUDITOR_SALES`, `DIRECTOR` | Fase 2 |
| 5 | **CRM e Pos-Venda** | Cadastro unico de clientes, historico de medidas, preferencias, aniversarios, reativacao e recompra | `ONLINE_CRM`, `SALES`, `DIRECTOR` | Fase 2 |
| 6 | **Estoque e Logistica** | Controle de giro, transferencia entre unidades, inventario ciclico e acuracidade | `OPERATIONS`, `FINANCE`, `DIRECTOR` | Fase 2 |
| 7 | **Comercial Presencial** | Metas diarias/mensais da loja fisica, conversao, PA (pecas por atendimento) e ticket medio | `SALES`, `AUDITOR_SALES`, `DIRECTOR` | Fase 3 |
| 8 | **Comercial Online** | Funil de atendimento WhatsApp/Instagram, tempo de resposta, leads e fechamentos digitais | `ONLINE_CRM`, `DIRECTOR` | Fase 3 |
| 9 | **Sob Medida e Noivos** | Jornadas longas (provas, datas de casamento, padrinhos, tecido, cronograma de entregas) | `SALES`, `TAILOR`, `DIRECTOR` | Fase 3 |
| 10 | **Visual Merchandising** | Padrao de vitrine, exposicao por colecao, checklists fotograficos semanais e reposicao | `OPERATIONS`, `DIRECTOR` | Fase 3 |
| 11 | **E-commerce Nuvemshop** | Sincronizacao de pedidos online, catalogo, despacho e ajustes vinculados a compras web | `ONLINE_CRM`, `OPERATIONS`, `FINANCE` | Fase 3 |
| 12 | **Diretoria** | Painel executivo consolidado, visao multi-unidade, excecoes criticas e aprovacoes estrategicas | `DIRECTOR` | Fase 4 |
| 13 | **Financeiro** | Conciliacao de recebiveis (Stone/Mercado Pago), DRE gerencial, fluxo de caixa e repasses | `FINANCE`, `DIRECTOR` | Fase 4 |
| 14 | **Recursos Humanos (RH)** | Escalas, ponto, comissionamento auditado, metas individuais e avaliacoes | `DIRECTOR`, `FINANCE` | Fase 4 |
| 15 | **Cultura e Servicos Gerais** | Rituais internos, onboarding de equipe, manutencao predial e suprimentos da loja | `OPERATIONS`, `DIRECTOR` | Fase 4 |
| 16 | **Marketing** | Calendario de campanhas, ROI por canal, eventos em loja e trafego pago | `ONLINE_CRM`, `DIRECTOR` | Fase 4 |
| 17 | **IA Jarvis e Indicadores** | Assistente executivo com resumo matinal, alertas inteligentes e BI consolidado cross-modulo | `DIRECTOR`, `FINANCE`, `AUDITOR_SALES` | Fase 5 |

*(Observacao sobre agrupamento: no menu executivo, "Indicadores e Relatorios" e "IA Jarvis" consolidam os dados transversais dos modulos anteriores, completando a arquitetura de 17 modulos descrita na visao do sistema).*

## 3. Escopo Fechado do MVP (Fase 1 Entregue)

Para garantir entrega solida, testavel e pronta para uso imediato no balcao da loja, o escopo da **Fase 1** foi fechado com os seguintes entregaveis verificaveis:

### Incluso na Fase 1

* **Core completo:**
  * Cadastro multi-unidade (`StoreUnit`) e departamentos (`Department`).
  * Autenticacao hibrida: PIN touch de 4 a 6 digitos (troca rapida em tablet) + e-mail/senha (acesso remoto Diretoria/Financeiro), com sessao HMAC-SHA256 e bloqueio de 5 minutos apos 5 tentativas invalidas.
  * RBAC completo para 7 perfis (`DIRECTOR`, `FINANCE`, `AUDITOR_SALES`, `SALES`, `ONLINE_CRM`, `TAILOR`, `OPERATIONS`).
  * Trilha de Auditoria imutavel (`AuditLog` append-only) em todas as operacoes criticas.
* **Modulo de Alfaiataria e Ajustes completo:**
  * Criacao de OS sequencial (`OS-0001`) com 1 a 10 itens, medidas tradicionais em cm (Camisa/Paleto e Calca) e fotos de imperfeicao previa com compressao HTML5 Canvas.
  * Motor de impressao A4 nativo com QR Code SVG: Via 1 (Cliente), Via 2 (Interno Loja), Via 3 (Costureira com marcacao FURO) e Etiqueta de Cabide.
  * Pagina publica/rapida de leitura de QR Code (`/os/[code]`).
  * Fluxo completo de 5 etapas (Entrada, Romaneio/Envio, Retorno com Via 3, CQ + Retrabalho + WhatsApp 1-clique, Entrega Final).
  * Trava anti-autoauditoria na Auditoria 08h00 e trava tripla obrigatoria para liberacao financeira.
  * Dashboard com KPIs em tempo real e Gestao por Excecao.

### Explicitamente Fora da Fase 1 (Backlog Controlado)

* Integracao automatica via API com Phibo ERP, Kommo CRM, Nuvemshop, Stone ou Mercado Pago (documentadas no estudo de viabilidade para Fases 3 e 4).
* Envio automatico em segundo plano pela API oficial do WhatsApp Business (na Fase 1 utiliza-se disparo assistido por WhatsApp 1-Clique com `wa.me/55...` e registro auditado em banco).
* Gestao de tarefas recorrentes (Konclui), registro de atendimento CAVABEM, escala de RH e assistente IA Jarvis.

## 4. Entregas Detalhadas das 5 Fases

### Fase 1: Fundacao e Alfaiataria (Concluida neste Repositorio)
* Infraestrutura Next.js 16 + Prisma + PostgreSQL + CI/CD.
* Autenticacao hibrida, RBAC e `AuditLog`.
* Fluxo integral de Alfaiataria e Ajustes + Impressao 3 Vias + Travas Financeira e 08h00.

### Fase 2: Operacao Diaria, Estoque e Atendimento Consultivo
* **Modulo Tarefas (Konclui):** checklists diarios, evidencia fotografica opcional e pontuacao de execucao.
* **Modulo CAVABEM:** registro rapido pos-atendimento vinculando pecas provadas e vendidas.
* **CRM Basico:** tabela `Customer` unificada, reaproveitamento automatico de medidas entre OSs do mesmo cliente e historico de visitas.
* **Estoque Basico:** inventario ciclico, acuracidade de estoque e movimentacoes basicas.

### Fase 3: Expansao Comercial, Noivos e Omnichannel
* **Comercial Presencial e Online:** paineis de metas, conversao, PA, ticket medio e funil digital.
* **Sob Medida e Noivos:** cronograma multi-provas, dossie de noivo/padrinhos e reserva de tecidos.
* **Visual Merchandising:** checklists de vitrine e exposicao.
* **E-commerce Nuvemshop:** webhook de pedidos pagos e vinculacao automatica com estoque/ajustes.

### Fase 4: Governanca Executiva, ERP e Financeiro Integrado
* **Integracoes oficiais:** Phibo ERP (estoque/fiscal), Kommo CRM (leads) e gateways Stone / Mercado Pago (conciliacao).
* **Financeiro e Diretoria:** fluxo de caixa consolidado, DRE gerencial e controle de repasses a terceiros.
* **RH, Cultura e Marketing:** comissionamento automatico com base em vendas validadas, calendario de campanhas e manutencao predial.

### Fase 5: Inteligencia Artificial (Jarvis) e BI Cross-Modulo
* **IA Jarvis:** resumo executivo diario automatico, deteccao proativa de anomalias (ex.: aumento de retrabalho por costureira ou queda de aderencia CAVABEM) e rascunhos de mensagens de reativacao para aprovacao humana.
* **Indicadores e Relatorios:** painel gerencial unificado comparando unidades, departamentos e periodos.
