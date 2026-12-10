# 04. Banco de Dados e Diagrama Entidade-Relacionamento (ERD)

## 1. Visao Geral da Modelagem

O banco de dados do **MR. WICK OS** utiliza **PostgreSQL 16** gerenciado via **Prisma ORM 6**. O schema atual concentra os modelos do **Core** e da **Alfaiataria e Ajustes**, com chaves estrangeiras e indices pensados para rastreabilidade completa e evolucao modular.

### Convencoes de Projeto

* **Identificadores:** strings CUID (`@id @default(cuid())`) para chaves primarias, combinadas com codigos humanos sequenciais (`OS-0001`, `ROM-0001`, `LOJA-01`).
* **Auditoria Imutavel:** a tabela `AuditLog` armazena `previousState`, `newState` e `metadata` em colunas `Json`, sem relacionamentos de cascata que possam apagar registros historicos.
* **Integridade:** nenhuma operacao de negocio exclui `ServiceOrder` ou `AuditLog`.

## 2. Diagrama ERD (Core + Alfaiataria + Previsao Futura)

```mermaid
erDiagram
    StoreUnit ||--o{ User : "possui colaboradores"
    StoreUnit ||--o{ ServiceOrder : "origina OS"
    Department ||--o{ User : "agrupa"
    User ||--o{ ServiceOrder : "vende (sellerId)"
    User ||--o{ BatchManifest : "envia (sentById)"
    BatchManifest ||--o{ ServiceOrder : "agrupa no lote"
    ServiceOrder ||--o{ ServiceOrderItem : "contem 1 a 10 itens"
    ServiceOrder ||--o{ ServiceOrderPhoto : "registra fotos previas"
    User ||--o{ ServiceOrderPhoto : "envia foto"
    User ||--o{ AuditLog : "atua como actorId"

    StoreUnit {
        string id PK
        string code UK
        string name
        string address
        string phone
        boolean isActive
    }

    Department {
        string id PK
        string code UK
        string name
        string description
    }

    User {
        string id PK
        string name
        string email UK
        string phone
        Role role
        string departmentId FK
        string unitId FK
        string pinHash
        string passwordHash
        int failedPinAttempts
        datetime lockedUntil
        boolean isActive
    }

    BatchManifest {
        string id PK
        string code UK
        string tailorName
        datetime sentAt
        string sentById FK
        string notes
    }

    ServiceOrder {
        string id PK
        string code UK
        string unitId FK
        string customerName
        string customerPhone
        string sellerId FK
        datetime purchasedAt
        datetime expectedReturnAt
        int totalPieces
        boolean hasPriorImperfection
        OrderStatus status
        PieceLocation currentLocation
        float shirtSleeveCm
        float pantsLengthCm
        boolean via3SignedReturned
        float tailorServiceCost
        QcStatus qcStatus
        int reworkCount
        datetime clientNotifiedAt
        DailyAuditStatus dailyAuditStatus
        boolean paymentReleased
        string batchManifestId FK
    }

    ServiceOrderItem {
        string id PK
        string serviceOrderId FK
        int itemNumber
        int quantity
        string garmentDescription
        string adjustmentRequested
        string priorImperfection
    }

    ServiceOrderPhoto {
        string id PK
        string serviceOrderId FK
        int itemNumber
        string url
        string caption
        string uploadedById FK
    }

    AuditLog {
        string id PK
        string entityType
        string entityId
        string action
        string actorId
        json previousState
        json newState
        json metadata
        datetime createdAt
    }

    Customer_Futuro ||--o{ ServiceOrder : "vincula historico (Fase 2)"
    Customer_Futuro ||--o{ CavabemLook_Futuro : "recebe atendimento"
    User ||--o{ Task_Futuro : "executa rotina"

    Customer_Futuro {
        string id PK
        string name
        string phone UK
        string email
        json bodyMeasurements
        datetime lastPurchaseAt
    }

    Task_Futuro {
        string id PK
        string unitId FK
        string title
        string departmentId FK
        string assigneeId FK
        string status
        datetime dueAt
    }

    CavabemLook_Futuro {
        string id PK
        string customerId FK
        string sellerId FK
        int stepsCompletedScore
        boolean closedSale
        datetime createdAt
    }
```

## 3. Detalhamento das Tabelas da Fase 1

### `StoreUnit` e `Department`
* `StoreUnit`: representa cada loja fisica ou centro operacional (ex.: `LOJA-01`, `Mr. WICK Flagship (Demo)`).
* `Department`: organiza os setores empresariais (Diretoria, Financeiro, Comercial Presencial, Comercial Online e CRM, Alfaiataria e Ajustes, Visual Merchandising e Operacoes).

### `User`
* Armazena `pinHash` (obrigatorio, gerado com `bcryptjs` para acesso rapido em tablet) e `passwordHash` (opcional, habilitado para acesso remoto de `DIRECTOR` e `FINANCE`).
* Controles de protecao contra forca bruta: `failedPinAttempts` e `lockedUntil` (bloqueio de 5 minutos apos 5 tentativas invalidas).

### `ServiceOrder`, `ServiceOrderItem` e `ServiceOrderPhoto`
* `ServiceOrder`: entidade central do fluxo de 5 etapas, contendo blocos completos de medidas tradicionais de camisa/paleto (`shirtSleeveCm`, `shirtCuffCm`, `shirtCollarCm`, `shirtWaistCm`, `shirtLengthCm`, `shirtShoulderNotes`) e calca (`pantsLengthCm`, `pantsHemType`, `pantsLegOpeningCm`, `pantsWaistCm`, `pantsWaistAction`), alem dos campos auditaveis das Etapas 1 a 5, Auditoria 08h00 e Liberacao Financeira.
* `ServiceOrderItem`: limitado a `itemNumber` de 1 a 10 com chave unica composta `@@unique([serviceOrderId, itemNumber])` para espelhar fielmente a grade de 10 linhas das Vias 1, 2 e 3.
* `ServiceOrderPhoto`: referencia imagens armazenadas no Supabase Storage ou em `public/uploads/`.

### `BatchManifest`
* Agrupa lotes de OSs enviados fisicamente ao atelie (`ROM-0001`), permitindo conferencia de saida e emissao de folha de romaneio em A4.

### `AuditLog`
* Tabela *append-only* (somente insercao). Armazena `entityType` (ex.: `"ServiceOrder"`, `"BatchManifest"`, `"Auth"`), `entityId`, `action` (ex.: `"CREATE"`, `"SEND_TO_TAILOR"`, `"AUDIT_08H_BLOCKED_SELF"`, `"FINANCE_RELEASE"`, `"WHATSAPP_NOTIFY"`), `actorId`, estado anterior, estado novo e metadados (como IP/motivo).

## 4. Previsao de Expansao para Fases 2 a 5

As entidades sinalizadas com sufixo `_Futuro` no diagrama (`Customer_Futuro` -> `customers`, `Task_Futuro` -> `tasks`, `CavabemLook_Futuro` -> `cavabem_looks`) serao adicionadas em migracoes incrementais sem quebrar o schema da Fase 1:

1. **`customers`:** centralizara telefone normalizado (`E.164`), historico de medidas e datas de recompra, vinculando-se opcionalmente a `ServiceOrder.customerId` sem invalidar OSs legadas.
2. **`tasks`:** implementara o modulo Tarefas (Konclui) com checklists recorrentes, prazos e evidencias.
3. **`cavabem_looks`:** registrara a aplicacao das 7 etapas do metodo CAVABEM por atendimento e integrara com o modulo de CRM e indicadores comerciais.
