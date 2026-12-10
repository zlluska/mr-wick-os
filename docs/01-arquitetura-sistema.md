# 01. Arquitetura do Sistema (MR. WICK OS)

## 1. Visao Geral e Estilo Arquitetural

O **MR. WICK OS** adota uma arquitetura de **Monolito Modular Orientado a Dominio** sobre Next.js 16 (App Router) e PostgreSQL (Prisma ORM 6). Essa escolha prioriza velocidade de entrega, seguranca transacional (ACID) entre modulos, baixo custo operacional (compatibilidade com Tier Gratuito Vercel + Supabase) e evolucao organizada para os 17 modulos corporativos previstos.

Cada dominio funcional possui fronteiras claras em `src/modules/<dominio>/`, concentrando regras puras, validacoes e contratos de servico desacoplados da camada HTTP (`src/app/api/`) e da interface (`src/app/` e `src/components/`).

### Principios Estruturais

1. **Fonte Unica de Regras Criticas:** travas de auditoria, matriz RBAC e calculos de KPI residem em modulos puros testaveis (`src/modules/core/rbac.ts`, `src/modules/tailoring/kpis.ts`) sem depender de detalhes de UI.
2. **Transacionalidade e Imutabilidade:** alteracoes de estado operacional (como criacao de OS, transicoes de etapa, auditoria 08h00 e liberacao financeira) gravam simultaneamente a entidade principal e o evento em `AuditLog` dentro da mesma transacao Prisma.
3. **Operacao Offline-Friendly para Impressao e Tablet:** a interface de balcao (PWA) comprime imagens localmente via HTML5 Canvas e gera documentos A4 e QR Codes em SVG diretamente no navegador, reduzindo dependencia de servicos externos de renderizacao PDF.
4. **Degradacao Elegante de Storage:** em producao, evidencias fotograficas sao enviadas para o Supabase Storage; em ambiente local ou de demonstracao sem credenciais externas, o sistema armazena automaticamente em `public/uploads/`.

## 2. Organizacao Modular por Dominio

### Dominios Implementados na Fase 1 (MVP)

| Dominio | Diretorio | Responsabilidades |
| :- | :- | :- |
| **Core** | `src/modules/core/` | Autenticacao hibrida (`auth.ts` com PIN bcrypt + lockout e HMAC-SHA256), matriz de permissoes e travas (`rbac.ts`), trilha imutavel (`audit.ts`) |
| **Tailoring (Alfaiataria)** | `src/modules/tailoring/` | Formatacao `OS-XXXX`, geracao de deep link WhatsApp (`utils.ts`), calculos puros de KPIs e excecoes (`kpis.ts`) |
| **Infraestrutura Compartilhada** | `src/lib/` | Singleton `PrismaClient` seguro para hot reload (`prisma.ts`) e adaptador de storage com fallback local (`storage.ts`) |

### Contratos Previstos para Modulos Futuros

Para evitar acoplamento prematuro e preservar a clareza arquitetural das Fases 2 a 5, os proximos modulos seguirao o mesmo padrao de encapsulamento em `src/modules/`:

* **`src/modules/tasks/` (Tarefas Konclui):** motor de checklists recorrentes por turno, abertura e fechamento de loja, metas individuais e disparo de alertas por atraso.
* **`src/modules/cavabem/` (Metodo CAVABEM):** registro estruturado da jornada de atendimento consultivo (Conexao, Analise, Valor, Ajustes/Fechamento, Beneficios, Entrega, Manutencao), vinculando looks vendidos e taxa de aderencia por consultora.
* **`src/modules/crm/` (CRM e Reativacao):** base unificada de clientes (`Customer`), historico de medidas, preferencias de estilo, gatilhos de pos-venda, aniversarios e campanhas de reativacao e recompra.
* **`src/modules/jarvis/` (IA Jarvis):** camada de orquestracao com OpenAI API usando contexto somente leitura (KPIs, excecoes de OS, tarefas atrasadas e CRM) para gerar briefings matinais a Diretoria e sugestoes de abordagem comercial com aprovacao humana obrigatoria.

## 3. Diagrama de Componentes e Container (Estilo C4)

```mermaid
flowchart TD
    subgraph Clientes["Camada de Acesso (PWA / Navegador)"]
        Tablet["Tablet Balcao Loja (Login por PIN Touch)"]
        Desktop["Desktop Diretoria e Financeiro (E-mail e Senha)"]
        Print["Impressora Termica / A4 (3 Vias + Etiqueta)"]
    end

    subgraph NextApp["MR. WICK OS (Next.js 16 App Router)"]
        UI["Camada UI: Paginas App Router e Componentes React"]
        PrintEngine["Motor Impressao A4 HTML + QR Code SVG"]
        API["Rotas API REST (/api/auth, /api/tailoring, /api/audit-logs)"]

        subgraph Domain["Camada de Dominio (src/modules)"]
            CoreAuth["core/auth.ts (HMAC Cookie, Bcrypt, Lockout)"]
            CoreRbac["core/rbac.ts (Matriz 7 Perfis e Travas Duras)"]
            CoreAudit["core/audit.ts (Append-Only AuditLog)"]
            Tailoring["tailoring/utils.ts e kpis.ts"]
            Future["Contratos Futuros: tasks, cavabem, crm, jarvis"]
        end

        subgraph Infra["Infraestrutura (src/lib)"]
            PrismaLib["prisma.ts (Singleton ORM 6)"]
            StorageLib["storage.ts (Adapter Supabase / Local)"]
        end
    end

    subgraph Dados["Persistencia e Servicos Externos"]
        PG["PostgreSQL 16 (Docker Local ou Supabase)"]
        SupaStorage["Supabase Storage (Bucket tailoring-photos) ou public/uploads"]
        WhatsApp["WhatsApp Deep Link (wa.me/55)"]
    end

    Tablet --> UI
    Desktop --> UI
    UI --> PrintEngine
    PrintEngine --> Print
    UI --> API
    UI --> WhatsApp
    API --> CoreAuth
    API --> CoreRbac
    API --> CoreAudit
    API --> Tailoring
    CoreAuth --> PrismaLib
    CoreAudit --> PrismaLib
    Tailoring --> PrismaLib
    API --> StorageLib
    PrismaLib --> PG
    StorageLib --> SupaStorage
```

## 4. Justificativa da Stack Tecnologica

| Tecnologia | Versao / Papel | Justificativa Tecnica e de Negocio |
| :- | :- | :- |
| **Next.js (App Router)** | `16.x` (Fullstack Web + API) | Unifica frontend PWA e API REST no mesmo projeto, reduz latencia de deploy, simplifica tipagem ponta a ponta e elimina infraestrutura separada de BFF. |
| **TypeScript (Strict)** | `5.x` | Garante seguranca de contratos entre schema Prisma, rotas de API, funcoes de RBAC e formularios complexos de medidas. |
| **Tailwind CSS** | `v4` | Estilizacao rapida, consistente com o Design System Mr. WICK (Charcoal `#1C1917`, Creme `#FAF7F2`, Bronze `#A68A5B`) e suporte direto a regras `@media print` e `@page A4`. |
| **Prisma ORM** | `6.19.x` | Migracoes declarativas, consultas tipadas, transacoes atomicas e suporte nativo ao modelo `DATABASE_URL` (pooler) + `DIRECT_URL` exigido pelo Supabase. |
| **PostgreSQL** | `16` (Docker / Supabase) | Banco relacional robusto com suporte nativo a tipos `Json` para `AuditLog`, integridade referencial rigorosa e custo zero inicial no Supabase Free Tier. |
| **Zod + bcryptjs + qrcode** | Validacao, Hash e Etiquetas | Validacao rigorosa de payloads (`1 a 10` itens de OS), hashing seguro de PINs/senhas sem dependencias nativas C++ e geracao instantanea de QR Code SVG offline. |
| **Vitest + ESLint** | Testes e Qualidade | Execucao ultrarrapida de testes unitarios das regras de negocio (travas de auditoria, KPIs e formatacao) integrados ao pipeline de CI no GitHub Actions. |

## 5. Estrategia de Evolucao e Escalabilidade

1. **Separacao de leitura pesada:** quando os relatorios historicos cross-modulo crescerem (Fase 5), consultas analiticas podem usar views materializadas ou replicas de leitura no PostgreSQL sem alterar os modelos transacionais.
2. **Filas de integracao (Webhooks/Sync):** ao integrar Phibo ERP, Kommo CRM e Nuvemshop (Fase 3 e 4), eventos externos serao recebidos em endpoints idempotentes com registro em tabela de fila/outbox para reprocessamento seguro.
3. **Autenticacao por Unidade (`StoreUnit`):** toda entidade operacional ja carrega `unitId`, permitindo expansao multi-loja com isolamento logico imediato por filial.
