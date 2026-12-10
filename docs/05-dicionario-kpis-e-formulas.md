# 05. Dicionario de KPIs e Formulas Oficiais

Este dicionario padroniza todos os indicadores operacionais e estrategicos do **MR. WICK OS**, definindo formulas matematicas, fonte de dados, tratamento de divisao por zero, regra para cancelamentos e metas configuraveis.

## 1. Regras Gerais de Calculo

1. **Divisao por Zero:** sempre que o denominador for `0` (lista vazia, ausencia de entregas ou zero atendimentos no periodo), a funcao de calculo retorna exatamente `0` (nunca `NaN`, `Infinity` ou `null`).
2. **Tratamento de Cancelamentos (`status === "CANCELLED"`):**
   * Ordens canceladas **nao entram** no denominador de pontualidade, retrabalho, tempo medio de giro ou custo de atelie.
   * Ordens canceladas sao contabilizadas separadamente no indicador de **Taxa de Cancelamento** para visibilidade de perdas ou erros de marcacao.
3. **Arredondamento:** percentuais sao calculados com precisao e exibidos com 1 casa decimal (ex.: `94.5%`); valores monetarios utilizam 2 casas decimais (`R$`).

## 2. KPIs da Alfaiataria e Ajustes (Implementados na Fase 1)

| KPI | Formula | Denominador / Filtro | Tratamento Zero e Cancelamentos | Meta Sugerida (Configuravel) |
| :- | :- | :- | :- | :- |
| **OSs Ativas** | Contagem de OSs com `status` em `STAGE_1_ENTRY`, `STAGE_2_SENT_TO_TAILOR`, `STAGE_3_RETURNED_FROM_TAILOR`, `STAGE_4_QC` ou `REWORK` | Todas as OSs da unidade no recorte | Exclui `STAGE_5_DELIVERED` e `CANCELLED` | Capacidade saudavel <= 40 OSs simultaneas por loja |
| **Pontualidade de Ajustes (%)** | `(OSs entregues ou aprovadas no CQ com data <= expectedReturnAt / Total de OSs concluidas com prazo definido) * 100` | OSs nao canceladas que atingiram `STAGE_4_QC` (aprovada) ou `STAGE_5_DELIVERED` | Se total elegivel = 0, retorna `0`. Exclui `CANCELLED` | >= 95.0% |
| **Indice de Retrabalho (%)** | `(OSs com reworkCount > 0 ou status === REWORK / Total de OSs que passaram pelo CQ) * 100` | OSs nao canceladas com `qcStatus !== PENDING` ou `reworkCount > 0` | Se total = 0, retorna `0`. Exclui `CANCELLED` | <= 3.0% |
| **OSs Atrasadas (Excecao)** | Contagem de OSs ativas onde `now > expectedReturnAt` | OSs nao entregues e nao canceladas | Retorna `0` se nao houver atrasos | 0 OSs atrasadas |
| **Tempo Medio de Giro (Turnaround em horas)** | `Soma(horas entre markedAt e deliveredAt ou qcReceivedAt) / Total de OSs concluidas` | OSs concluidas com timestamps validos | Se total = 0, retorna `0`. Valores negativos clampados em `0` | <= 72h (3 dias uteis) |
| **Custo Total e Medio de Atelie (R$)** | Total: `Soma(tailorServiceCost)`. Medio: `Total / OSs com custo informado > 0` | OSs nao canceladas com `tailorServiceCost != null` | Se contagem = 0, medio = `0` | Variavel por mix de pecas (alerta acima do teto por peca) |
| **Pendencias Auditoria 08h00** | Contagem de OSs ativas ou em CQ com `dailyAuditStatus === PENDING` ou `ISSUE` | OSs nao canceladas | Retorna `0` se todas auditadas `OK` | 0 pendencias apos 09h00 |
| **Pagamentos Bloqueados** | Contagem de OSs com `tailorServiceCost > 0`, `paymentReleased === false` e nao canceladas | OSs com servico realizado aguardando 3 travas | Mostra exatamente quais travas faltam (`Via 3`, `CQ`, `08h00`) | 0 bloqueios com mais de 48h apos CQ |

## 3. KPIs Corporativos Cross-Modulo (Fases 2 a 5)

Os indicadores abaixo compoem o dicionario corporativo oficial do **MR. WICK OS** para os modulos das Fases 2 a 5:

| KPI | Modulo | Formula Oficial | Tratamento de Zero e Cancelamentos | Meta Base |
| :- | :- | :- | :- | :- |
| **Taxa de Execucao (Tarefas)** | Tarefas Konclui (Fase 2) | `(Tarefas concluidas no periodo / Tarefas programadas no periodo) * 100` | Se programadas = 0, retorna `0`. Tarefas canceladas pela Diretoria saem do denominador | >= 95.0% |
| **Pontualidade Operacional** | Tarefas Konclui (Fase 2) | `(Tarefas concluidas ate dueAt / Total de tarefas concluidas) * 100` | Se concluidas = 0, retorna `0` | >= 90.0% |
| **Taxa de Conversao (Loja/Online)** | Comercial (Fase 3) | `(Atendimentos ou leads convertidos em venda / Total de atendimentos validos) * 100` | Se atendimentos = 0, retorna `0`. Vendas estornadas integralmente reduzem o numerador | Presencial >= 45%; Online >= 18% |
| **Ticket Medio (R$)** | Comercial (Fase 3) | `Faturamento liquido no periodo / Quantidade de vendas concluidas` | Se vendas = 0, retorna `0`. Exclui pedidos cancelados | Configuravel por loja e sazonalidade |
| **PA (Pecas por Atendimento)** | Comercial (Fase 3) | `Total de pecas vendidas / Quantidade de atendimentos com venda` | Se vendas = 0, retorna `0`. Pecas devolvidas/canceladas ajustam o saldo | >= 2.4 pecas |
| **Indice CAVABEM (%)** | CAVABEM (Fase 2) | `(Soma de etapas CAVABEM executadas nos atendimentos / (Total atendimentos * 7)) * 100` | Se atendimentos = 0, retorna `0` | >= 85.0% |
| **Taxa de Reativacao (%)** | CRM (Fase 2) | `(Clientes inativos > 90d que compraram apos campanha / Total de clientes contatados) * 100` | Se contatados = 0, retorna `0` | >= 12.0% |
| **Taxa de Recompra (%)** | CRM (Fase 2) | `(Clientes com >= 2 compras na janela de 12 meses / Total de clientes unicos no periodo) * 100` | Se clientes unicos = 0, retorna `0` | >= 35.0% |
| **Acuracidade de Estoque (%)** | Estoque e Logistica (Fase 2) | `(1 - (Soma absoluta de divergencias / Total de itens contados)) * 100` | Se itens contados = 0, retorna `0`. Limitado ao piso de `0%` | >= 98.5% |

## 4. Configuracao de Metas e Gestao por Excecao

Na filosofia do **MR. WICK OS**, a equipe gerencial nao precisa ler dezenas de tabelas saudaveis para encontrar um problema: o sistema destaca automaticamente apenas o que violou a meta (**Gestao por Excecao**).

* **Zona Verde (Dentro da Meta):** exibida de forma limpa nos cards resumidos do Dashboard (`#1F6E4A`).
* **Zona Amarela (Atencao / Alerta):** proxima do limite de prazo ou com pendencia de auditoria (`#B45309`).
* **Zona Vermelha (Excecao Critica):** OS vencida, retrabalho ativo ou pagamento travado (`#991B1B`), listada diretamente no painel de acao imediata.
* **Parametrizacao futura:** nas Fases 2 a 4, os limiares de meta (ex.: 95% de pontualidade, 3% de retrabalho, dias para inatividade CRM) serao armazenados por `StoreUnit` para calibragem executiva sem alteracao de codigo.
