# ADR-004: Trilha de Auditoria Imutavel (Append-Only) e Bloqueio de Exclusao de OS

* **Status:** Aceita
* **Data:** 2026-12-10
* **Contexto:** Governanca operacional, anti-autoauditoria e controle de pagamentos a terceiros

## Contexto e Problema

Em operacoes de alfaiataria terceirizada, os principais pontos de perda financeira e atrito com clientes ocorrem por:
1. Ordens de Servico apagadas apos erros ou divergencias com o atelie.
2. Vendedoras validando suas proprias OSs na conferencia matinal (autoauditoria).
3. Pagamentos liberados ao atelie sem comprovacao de retorno da Via 3 assinada ou sem controle de qualidade aprovado.

Sem imutabilidade historica, qualquer investigacao de retrabalho ou cobranca indevida perde confiabilidade.

## Decisao

Instituir na arquitetura do **MR. WICK OS**:
1. **Tabela `AuditLog` estritamente *append-only*:** toda criacao, edicao, transicao de etapa, disparo de WhatsApp, auditoria das 08h00 (incluindo tentativas bloqueadas), upload de foto, romaneio e liberacao financeira grava um registro imutavel via `createAuditLog()` dentro da transacao operacional.
2. **Proibicao absoluta de exclusao de OS:** `canDeleteServiceOrder()` retorna sempre `false`, e rotas `DELETE` em `/api/tailoring/orders` retornam HTTP `403`. Desistencias ou erros de lancamento usam exclusivamente transicao `CANCEL` com justificativa obrigatoria (`cancellationReason`).
3. **Trava anti-autoauditoria e trava tripla financeira:** aplicadas em funcoes puras testadas (`src/modules/core/rbac.ts`) e reforadas nas APIs antes de qualquer escrita.

## Alternativas Consideradas

* **Soft delete (`deletedAt`) com ocultacao na UI:** descartado porque ocultaria OSs da contagem operacional e abriria brecha para sumico de sequencia (`OS-0001`, `OS-0002`...). O cancelamento explicito com status `CANCELLED` mantem a sequencia integra e auditavel.
* **Triggers apenas no banco sem registro de contexto de aplicacao:** descartado porque triggers isolados nao capturam facilmente o motivo de negocio, a lista de `missingGates` ou tentativas bloqueadas na camada de API.

## Consequencias

* **Positivas:**
  * Rastreabilidade completa de ponta a ponta ("quem, quando, o que mudou e por que").
  * Confianca absoluta do Financeiro ao cruzar Via 3 fisica, CQ e Auditoria 08h00.
* **Negativas e Mitigacoes:**
  * Crescimento continuo da tabela `AuditLog` ao longo dos anos; mitigado pelo volume enxuto por loja (dezenas de eventos/dia) e possibilidade de arquivamento anual para armazenamento frio sem alterar dados recentes.
