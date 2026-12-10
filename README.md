# MR. WICK OS

> *"O classico resiste ao tempo."*
> Sistema Operacional Empresarial Modular para Varejo de Moda Masculina de Alto Padrao, com Nucleo de Governanca, Auditoria Imutavel e Modulo Completo de Alfaiataria e Ajustes (Fase 1 / MVP).

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-1C1917?style=flat-square&logo=githubactions&logoColor=A68A5B)](.github/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-1C1917?style=flat-square&logo=nextdotjs&logoColor=FAF7F2)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%20Strict-1C1917?style=flat-square&logo=typescript&logoColor=A68A5B)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma%20ORM-6.19-1C1917?style=flat-square&logo=prisma&logoColor=FAF7F2)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2F%20Supabase-1C1917?style=flat-square&logo=postgresql&logoColor=A68A5B)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-1C1917?style=flat-square&logo=tailwindcss&logoColor=A68A5B)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Vitest-1C1917?style=flat-square&logo=vitest&logoColor=A68A5B)](https://vitest.dev/)
[![PWA](https://img.shields.io/badge/PWA-Mobile%20%26%20Tablet-1C1917?style=flat-square)](#visao-executiva-e-arquitetural)

## Visao Executiva e Arquitetural

O **MR. WICK OS** e uma plataforma web progressiva (PWA) desenhada sob medida para substituir controles manuais, planilhas isoladas e papeis soltos por um sistema operacional auditavel, fluido no balcao da loja (tablet, desktop e celular) e rigoroso na governanca financeira.

A arquitetura adota um **Monolito Modular Orientado a Dominio** sobre Next.js 16 (App Router) e PostgreSQL (Prisma ORM), garantindo:

1. **Segregacao de funcoes e governanca desde o dia 1:** nenhuma Ordem de Servico (OS) pode ser apagada, toda transicao gera trilha imutavel em `AuditLog` e decisoes sensiveis exigem dupla ou tripla validacao.
2. **Operacao de balcao em alta velocidade:** autenticacao hibrida (PIN touch de 4 a 6 digitos para troca rapida de operador no tablet da loja; e-mail e senha para acesso remoto de Diretoria e Financeiro).
3. **Motor "Digita 1 vez, Imprime 3 Vias + Etiqueta":** geracao nativa de 4 templates A4 fieis ao fluxo fisico da alfaiataria, com QR Code SVG apontando para rastreio instantaneo em `/os/[code]`.
4. **Arquitetura preparada para 17 modulos empresariais:** o Core e o Modulo de Alfaiataria e Ajustes ja operam na Fase 1, com fronteiras limpas e contratos previstos para Tarefas (Konclui), CAVABEM, CRM, Jarvis IA e integracoes ERP/e-commerce.

Unidade demonstrativa configurada no seed: **Mr. WICK Flagship (Demo)**, Rua Dr. Jose Mariano, 651, Santo Antonio, Garanhuns/PE.

## Destaques Tecnicos da Fase 1 (MVP)

### 1. Modulo Completo de Alfaiataria e Ajustes (OS-0001)

* **Cadastro estruturado de OS:** numeracao sequencial automatica (`OS-0001`), de **1 a 10 itens** por ordem, com controle de quantidade, descricao da peca, ajuste solicitado e registro de imperfeicao previa.
* **Medidas Tradicionais em cm:** bloco dedicado para **Camisa / Paleto** (itens, manga, punho, colarinho, cintura, comprimento/barra e ombro/costas) e **Calca** (itens, comprimento/barra, tipo Normal ou Italiana, boca da calca, cintura e acao Apertar ou Soltar).
* **Evidencia fotografica com compressao no cliente:** upload de fotos de imperfeicao previa via HTML5 Canvas antes do envio, com suporte a Supabase Storage em producao e fallback local em `public/uploads/` em desenvolvimento.
* **Fluxo de 5 Etapas (Cadeia de Custodia):**
  1. **Etapa 1:** Ajuste marcado em loja (entrada e confirmacao do cliente).
  2. **Etapa 2:** Envio ao atelie com geracao de **Romaneio em lote** (`ROM-0001`).
  3. **Etapa 3:** Retorno do atelie com registro obrigatorio da **Via 3 assinada**, valor do servico e observacoes.
  4. **Etapa 4:** Controle de Qualidade (CQ) na loja (`APPROVED` ou `REPROVED` abrindo retrabalho auditado) e **WhatsApp 1-Clique** (`wa.me/55...`) para avisar o cliente assim que aprovado.
  5. **Etapa 5:** Entrega final ao cliente com registro do recebedor e baixa de custodia.
* **KPIs e Gestao por Excecao:** painel em tempo real com OSs ativas, taxa de pontualidade, indice de retrabalho, aguardando retirada, custo de atelie e alertas de atraso, pendencia de auditoria e pagamentos bloqueados.

### 2. Travas Duras de Auditoria e Governanca (RBAC)

As regras criticas sao aplicadas tanto na camada de servico/dominio quanto nas rotas de API e interface:

* **Proibicao absoluta de exclusao de OS:** `canDeleteServiceOrder()` retorna sempre `false`, e chamadas `DELETE` na API respondem com HTTP `403`. Correcoes ou desistencias usam apenas cancelamento auditado com justificativa.
* **Trava anti-autoauditoria (Auditoria 08h00):** uma vendedora ou auditora comercial (`AUDITOR_SALES`) nunca pode auditar uma OS cuja venda seja dela mesma (`actor.id === order.sellerId` retorna HTTP `403`). Apenas outra auditora ou `DIRECTOR` pode validar.
* **Trava Tripla de Liberacao Financeira:** o perfil `FINANCE` (ou `DIRECTOR`) so consegue liberar pagamento ao atelie quando todas as 3 condicoes estao cumpridas simultaneamente (caso contrario, a API retorna HTTP `422` listando `missingGates`):
  1. `via3SignedReturned === true` (Via 3 fisica devolvida e assinada na Etapa 3);
  2. `qcStatus === "APPROVED"` (Controle de Qualidade na Etapa 4 aprovado);
  3. `dailyAuditStatus === "OK"` (Auditoria diaria das 08h00 validada sem autoauditoria).
* **Trilha de Auditoria Imutavel (`AuditLog`):** modelo *append-only* que registra `previousState`, `newState`, `actorId` e metadados em toda criacao, edicao, transicao, notificacao WhatsApp, auditoria e liberacao financeira.

### 3. Motor de Impressao A4 (3 Vias + Etiqueta + QR Code)

Ao salvar uma OS, o operador pode abrir `/alfaiataria/[id]/imprimir` e imprimir individualmente ou em conjunto:

| Documento | Destino e Finalidade | Elementos Principais |
| :- | :- | :- |
| **Via 1: Comprovante do Cliente** | Entregue ao cliente na marcacao | Cabecalho Mr. WICK, tabela de 10 itens, medidas em cm, observacoes, assinaturas e Recibo de Retirada |
| **Via 2: Controle Interno Loja** | Arquivo ativo da loja (cadeia de custodia) | Tabela de 10 itens, medidas compactas, blocos das 5 etapas, Auditoria 08h00 e Supervisao Financeira |
| **Via 3: OS da Costureira / Atelie** | Acompanha a peca fisica ate o retorno | Marcacao circular "FURO" no topo direito, medidas em cm, preenchimento da costureira e aviso para grampear na Via 2 |
| **Etiqueta de Cabide** | Presa diretamente na peca/cabide | QR Code SVG para `/os/[code]`, codigo `OS-XXXX`, cliente, quantidade de pecas, prazo e vendedor |

## Instalacao Rapida (Local, Docker e Supabase)

### Pre-requisitos

* Node.js 22+ (recomendado Node 24 LTS, conforme pipeline de CI)
* npm 10+
* Docker e Docker Compose (para PostgreSQL local) ou conta gratuita no Supabase

### Passo 1: Clonar e configurar variaveis de ambiente

```bash
git clone <url-do-repositorio>
cd mr-wick-os
cp .env.example .env
npm ci
```

Edite `.env` definindo `DATABASE_URL`, `DIRECT_URL` e um `AUTH_SECRET` forte (minimo de 32 caracteres aleatorios). Para rodar localmente sem Supabase Storage, mantenha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` vazios: as fotos serao salvas automaticamente em `public/uploads/`.

### Passo 2: Subir o banco de dados PostgreSQL

Opcao A, com Docker Compose local:

```bash
docker compose up -d
```

Opcao B, com Supabase (producao / nuvem gratuita):

* Crie um projeto no Supabase, copie a *Connection String* (Transaction Pooler para `DATABASE_URL` e Direct Connection para `DIRECT_URL`) para o `.env`.
* Opcionalmente, crie o bucket `tailoring-photos` no Supabase Storage e preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.

### Passo 3: Aplicar schema, popular dados demo e iniciar

```bash
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

### Comandos de Verificacao e Qualidade

```bash
npx prisma validate
npm run lint
npm run typecheck
npm test
npm run build
```

## Credenciais Demo Sanitizadas (Portifolio e LGPD)

Todos os dados presentes em `prisma/seed.ts` sao **ficticios e sanitizados** para demonstracao publica em portifolio, em conformidade com a LGPD. Nenhuma credencial ou dado de cliente real reside no codigo fonte.

| Colaborador (Demo) | Perfil (`Role`) | Departamento | PIN (Tablet Loja) | E-mail / Senha (Acesso Remoto) |
| :- | :- | :- | :- | :- |
| **Eduardo Diretor** | `DIRECTOR` | Diretoria | `1111` | `diretoria@mrwick.demo` / `MrWick@2026` |
| **Joao Financeiro** | `FINANCE` | Financeiro | `2222` | `financeiro@mrwick.demo` / `MrWick@2026` |
| **Marina Auditora** | `AUDITOR_SALES` | Comercial Presencial | `3333` | Nao habilitado (uso por PIN) |
| **Camila Vendedora** | `SALES` | Comercial Presencial | `4444` | Nao habilitado (uso por PIN) |
| **Sofia Online** | `ONLINE_CRM` | Comercial Online e CRM | `5555` | Nao habilitado (uso por PIN) |
| **Mestre Antonio** | `TAILOR` | Alfaiataria e Ajustes | `6666` | Nao habilitado (uso por PIN) |
| **Beatriz Operacoes** | `OPERATIONS` | Visual Merchandising e Operacoes | `7777` | Nao habilitado (uso por PIN) |

O seed tambem cria 4 Ordens de Servico de exemplo (`OS-0001` a `OS-0004`), incluindo um caso especifico (`OS-0004` vinculada a `Marina Auditora`) para testar ao vivo a trava anti-autoauditoria das 08h00.

## Mapa de Pastas do Repositorio

```text
mr-wick-os/
├── .github/                  # CI (GitHub Actions) e templates de PR/Issues
├── docs/                     # Documentacao tecnica, arquitetura, KPIs, RBAC e ADRs
│   ├── adr/                  # Architecture Decision Records (ADR-001 a ADR-004)
│   ├── 01-arquitetura-sistema.md
│   ├── 02-mapeamento-modulos-e-roadmap.md
│   ├── 03-fluxogramas-processos.md
│   ├── 04-banco-de-dados-erd.md
│   ├── 05-dicionario-kpis-e-formulas.md
│   ├── 06-matriz-rbac-e-permissoes.md
│   ├── 07-viabilidade-integracoes.md
│   ├── 08-custos-cronograma-manutencao.md
│   └── 09-seguranca-lgpd-testes-propriedade.md
├── prisma/
│   ├── schema.prisma         # Modelagem Core + Alfaiataria + AuditLog
│   └── seed.ts               # Seed idempotente com dados demo sanitizados
├── src/
│   ├── app/                  # Next.js App Router (paginas PWA e rotas API REST)
│   │   ├── api/              # Endpoints autenticados, RBAC e travas de auditoria
│   │   ├── alfaiataria/      # Lista, Nova OS, Detalhe 5 Etapas, Romaneio, Impressao A4
│   │   ├── dashboard/        # KPIs e Gestao por Excecao
│   │   ├── login/            # Autenticacao Hibrida (PIN touch + E-mail/Senha)
│   │   └── os/[code]/        # Consulta rapida via QR Code
│   ├── components/           # AppShell e templates de impressao A4/Etiqueta
│   ├── lib/                  # Singleton Prisma e provedor de Storage (Supabase/local)
│   └── modules/
│       ├── core/             # Auth HMAC/bcrypt, RBAC puro e AuditLog append-only
│       └── tailoring/        # Utilitarios OS-XXXX, deep link WhatsApp e KPIs puros
├── tests/                    # Suite Vitest (travas de auditoria, KPIs, utilitarios)
├── docker-compose.yml        # PostgreSQL 16 local para desenvolvimento
├── CONTRIBUTING.md           # Padroes de contribuicao, testes e commits
└── SECURITY.md               # Politica de divulgacao responsavel e boas praticas
```

## Roadmap das 5 Fases (17 Modulos Empresariais)

O detalhamento completo esta em [docs/02-mapeamento-modulos-e-roadmap.md](docs/02-mapeamento-modulos-e-roadmap.md).

| Fase | Escopo Principal | Modulos Cobertos | Status |
| :- | :- | :- | :- |
| **Fase 1 (MVP)** | Fundacao segura e operacao de ajustes | Core (Unidades, Auth, RBAC, AuditLog) e Alfaiataria e Ajustes | Entregue |
| **Fase 2** | Rotinas, atendimento, estoque e metodo comercial | Tarefas (Konclui), CAVABEM, CRM basico, Estoque/Logistica | Planejada |
| **Fase 3** | Venda consultiva, omnichannel e noivos | Comercial Presencial, Comercial Online, Sob Medida e Noivos, Visual Merchandising, Nuvemshop | Planejada |
| **Fase 4** | Governanca executiva, gente e integracoes ERP | Diretoria, Financeiro (Phibo/Stone/Mercado Pago), RH, Cultura e Servicos Gerais, Marketing | Planejada |
| **Fase 5** | Inteligencia artificial e BI consolidado | IA Jarvis (assistente executivo e operacional) e Indicadores e Relatorios Cross-Modulo | Planejada |

## Documentacao Complementar e Governanca

* **Arquitetura e Dados:** [Arquitetura do Sistema](docs/01-arquitetura-sistema.md) e [ERD do Banco de Dados](docs/04-banco-de-dados-erd.md)
* **Processos e Governanca:** [Fluxogramas de Processos](docs/03-fluxogramas-processos.md) e [Matriz RBAC e Travas](docs/06-matriz-rbac-e-permissoes.md)
* **Indicadores e Negocio:** [Dicionario de KPIs](docs/05-dicionario-kpis-e-formulas.md), [Viabilidade de Integracoes](docs/07-viabilidade-integracoes.md) e [Custos, Cronograma e Manutencao](docs/08-custos-cronograma-manutencao.md)
* **Seguranca e Conformidade:** [Seguranca, LGPD, Testes e Propriedade](docs/09-seguranca-lgpd-testes-propriedade.md), [SECURITY.md](SECURITY.md) e [CONTRIBUTING.md](CONTRIBUTING.md)
* **Decisoes Arquiteturais (ADRs):** [ADR-001](docs/adr/ADR-001-stack-nextjs-prisma-postgres.md), [ADR-002](docs/adr/ADR-002-autenticacao-hibrida-pin-rbac.md), [ADR-003](docs/adr/ADR-003-impressao-a4-html-nativa-qrcode.md) e [ADR-004](docs/adr/ADR-004-trilha-auditoria-imutavel.md)
