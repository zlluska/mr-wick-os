# ADR-001: Stack Fullstack Next.js 16 (App Router), Prisma ORM 6 e PostgreSQL

* **Status:** Aceita
* **Data:** 2026-12-10
* **Contexto:** Projeto MR. WICK OS (Fase 1 MVP: Core e Modulo de Alfaiataria e Ajustes)

## Contexto e Problema

O **MR. WICK OS** precisa entregar rapidamente uma aplicacao PWA responsiva (tablet no balcao, celular e desktop) com regras estritas de auditoria, relatorios em tempo real, upload de imagens e impressao em A4, mantendo custo inicial de infraestrutura zerado (Free Tier) e base solida para crescer ate 17 modulos empresariais.

Dividir o projeto prematuramente em microservicos ou em frontend + backend separados aumentaria o custo de manutencao, duplicaria tipos de contrato e exigiria dois deploys distintos.

## Decisao

Adotar um **Monolito Modular Fullstack** utilizando:
1. **Next.js 16 (App Router) com TypeScript estrito:** unifica interface React/Tailwind v4 e API Routes REST no mesmo repositorio.
2. **Prisma ORM 6:** fornece modelagem declarativa, migracoes versionadas e tipagem automatica para transacoes ACID.
3. **PostgreSQL 16 (Docker local + Supabase em producao):** garante integridade referencial, tipos `Json` nativos para `AuditLog` e portabilidade total sem lock-in.

## Alternativas Consideradas

* **Backend separado (NestJS/Express) + SPA Vite:** descartado na Fase 1 por dobrar configuracao de deploy, CORS, cookies cross-origin e manutencao de contratos.
* **BaaS puro (Supabase PostgREST/Client direto no navegador):** descartado porque regras criticas (trava anti-autoauditoria, trava tripla financeira e `AuditLog` append-only) exigem logica server-side coesa, testavel com Vitest e independente de RLS complexas para cada transicao.

## Consequencias

* **Positivas:**
  * Deploy unico na Vercel (Free Tier) conectado ao Supabase PostgreSQL (Free Tier).
  * Reaproveitamento direto de tipos e validadores Zod entre rotas de API e dominio.
  * Transacoes atomicas garantindo que `ServiceOrder` e `AuditLog` sejam gravados juntos.
* **Negativas e Mitigacoes:**
  * Acoplamento potencial se regras de negocio forem colocadas direto nas rotas; mitigado isolando o dominio puro em `src/modules/core/` e `src/modules/tailoring/`.
