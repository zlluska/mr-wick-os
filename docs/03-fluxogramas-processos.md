# 03. Fluxogramas de Processos e Travas de Auditoria

Este documento descreve os fluxos operacionais oficiais implementados no **MR. WICK OS**, incluindo as transicoes das 5 etapas da Alfaiataria, o tratamento de retrabalho, a Auditoria Diaria das 08h00 e a Liberacao Financeira.

## 1. Fluxo Principal da Alfaiataria e Ajustes (5 Etapas + Retrabalho)

```mermaid
flowchart TD
    Start(["Inicio: Cliente realiza compra e solicita ajuste"]) --> E1["Etapa 1: Entrada na Loja (STAGE_1_ENTRY)\nCadastro 1 a 10 itens, medidas em cm, fotos de imperfeicao previa"]
    E1 --> Print["Motor A4: Imprime Via 1 (Cliente), Via 2 (Loja), Via 3 (Atelie) e Etiqueta"]
    Print --> Rom["Etapa 2: Geracao de Romaneio (ROM-XXXX)\nEnvio fisico ao atelie (STAGE_2_SENT_TO_TAILOR)"]
    Rom --> Ret["Etapa 3: Retorno do Atelie (STAGE_3_RETURNED_FROM_TAILOR)\nConferencia fisica e checkbox: Via 3 voltou assinada? Valor R$"]
    Ret --> CQ{"Etapa 4: Controle de Qualidade na Loja (STAGE_4_QC)"}

    CQ -- "Aprovado (QC_APPROVE)" --> WPP["Liberado WhatsApp 1-Clique (wa.me/55)\nRegistra clientNotifiedAt e AuditLog"]
    CQ -- "Reprovado (QC_REPROVE)" --> Rework["Status REWORK (incrementa reworkCount)\nMotivo obrigatorio registrado em AuditLog"]
    Rework --> Rom

    WPP --> E5["Etapa 5: Entrega Final ao Cliente (STAGE_5_DELIVERED)<br/>Registra quem entregou e quem recebeu"]
    E5 --> End(["Fim da Custodia Fisica (PieceLocation: DELIVERED)"])
```

### Regras das Etapas Operacionais

1. **Etapa 1 (`STAGE_1_ENTRY`):** a peca esta fisicamente na loja (`PieceLocation = STORE`). O vendedor registra de 1 a 10 itens e documenta qualquer defeito ou imperfeicao previa com foto para proteger a loja contra contestacoes futuras.
2. **Etapa 2 (`STAGE_2_SENT_TO_TAILOR`):** as OSs pendentes sao agrupadas em um Romaneio (`ROM-0001`), registrando atelie destino e responsavel pelo envio (`PieceLocation = IN_TRANSIT` ou `TAILOR`).
3. **Etapa 3 (`STAGE_3_RETURNED_FROM_TAILOR`):** ao retornar para a loja, o operador informa o custo do servico (`tailorServiceCost`), quem confirmou no atelie e responde ao campo critico `via3SignedReturned` (se a Via 3 fisica voltou assinada e grampeada).
4. **Etapa 4 (`STAGE_4_QC` / `REWORK`):** a equipe da loja inspeciona os ajustes conforme as medidas em cm da Via 2.
   * Se **Aprovado (`QC_APPROVE`)**, o botao de **WhatsApp 1-Clique** e habilitado e registra `clientNotifiedAt` e `clientNotifiedById` no momento do clique.
   * Se **Reprovado (`QC_REPROVE`)**, e obrigatorio informar o motivo, o contador `reworkCount` e incrementado e a OS entra em `REWORK`, retornando para reenvio ao atelie.
5. **Etapa 5 (`STAGE_5_DELIVERED`):** na retirada pelo cliente, registra-se quem entregou (`deliveredById`) e o nome de quem recebeu (`receivedByName`), encerrando a custodia (`PieceLocation = DELIVERED`).

## 2. Fluxo da Auditoria Diaria das 08h00 (Trava Anti-Autoauditoria)

Todas as manhas, as 08h00, a Auditoria Comercial confere as pecas em loja, os prazos de retorno e os documentos fisicos (Via 2 + Via 3). A regra de ouro impede conflito de interesses.

```mermaid
flowchart TD
    StartAudit(["Auditoria 08h00: Operador seleciona OS para validar"]) --> CheckRole{"Perfil e AUDITOR_SALES ou DIRECTOR?"}
    CheckRole -- "Nao" --> BlockRole["Bloqueio HTTP 403: Perfil sem permissao de auditoria"]
    CheckRole -- "Sim" --> CheckSelf{"actor.id == order.sellerId?\n(Tentativa de autoauditoria)"}
    CheckSelf -- "Sim" --> BlockSelf["Bloqueio HTTP 403 (Trava Anti-Autoauditoria):\nVoce nao pode auditar uma OS da sua propria venda.\nSolicite a substituta ou Diretoria."]
    CheckSelf -- "Nao" --> Result{"Resultado da Conferencia"}
    Result -- "Conforme" --> SaveOK["Grava dailyAuditStatus = OK, dailyAuditById, dailyAuditDate + AuditLog"]
    Result -- "Divergencia" --> SaveIssue["Grava dailyAuditStatus = ISSUE, notas obrigatorias + AuditLog"]
```

## 3. Fluxo de Supervisao e Liberacao Financeira (Trava Tripla)

O pagamento a costureira/atelie terceirizado nao depende apenas da palavra verbal ou do retorno da peca. O sistema exige a validacao simultanea de tres portoes independentes.

```mermaid
flowchart TD
    StartFin(["FINANCE ou DIRECTOR solicita Liberacao Financeira"]) --> CheckFinRole{"Perfil e FINANCE ou DIRECTOR?"}
    CheckFinRole -- "Nao" --> DenyRole["Bloqueio HTTP 403: Apenas Financeiro ou Diretoria"]
    CheckFinRole -- "Sim" --> Gate1{"Trava 1:\nvia3SignedReturned == true?"}

    Gate1 -- "Nao" --> Missing["Adiciona 'Via 3 assinada' em missingGates"]
    Gate1 -- "Sim" --> Gate2{"Trava 2:\nqcStatus == APPROVED?"}

    Gate2 -- "Nao" --> Missing2["Adiciona 'CQ Etapa 4 Aprovado' em missingGates"]
    Gate2 -- "Sim" --> Gate3{"Trava 3:\ndailyAuditStatus == OK?"}

    Gate3 -- "Nao" --> Missing3["Adiciona 'Auditoria 08h00 OK' em missingGates"]
    Gate3 -- "Sim" --> Release["Libera Pagamento: paymentReleased = true,\npaymentReleasedAt, paymentReleasedById e AuditLog"]

    Missing --> Reject422["Bloqueio HTTP 422: Retorna lista completa de missingGates"]
    Missing2 --> Reject422
    Missing3 --> Reject422
```

## 4. Regra de Cancelamento vs Exclusao

* **Exclusao fisica (`DELETE`):** permanentemente bloqueada no codigo (`canDeleteServiceOrder() === false`) e nas rotas de API (HTTP `403`).
* **Cancelamento auditado (`CANCEL`):** permitido apenas a perfis autorizados (`DIRECTOR`, `AUDITOR_SALES`, `FINANCE`) mediante justificativa textual obrigatoria (`cancellationReason`), preservando todo o historico, fotos e eventos anteriores em `AuditLog`.
