# Guia de Contribuicao (MR. WICK OS)

Agradecemos o interesse em contribuir com o **MR. WICK OS**. Este documento define o fluxo de trabalho, os padroes de codigo e os requisitos obrigatorios de qualidade antes de qualquer Pull Request.

## Principios do Projeto

1. **Integridade e Auditoria Primeiro:** nunca remova ou enfraqueca travas de auditoria (`canDeleteServiceOrder`, trava anti-autoauditoria das 08h00, trava tripla de liberacao financeira ou registros em `AuditLog`).
2. **Privacidade e LGPD:** nunca suba credenciais reais, tokens, chaves de API, fotos reais ou dados pessoais reais de clientes em commits, seeds ou exemplos. Utilize apenas dados ficticios/sanitizados.
3. **Padrao de Pontuacao:** nao utilize travessao (U+2014), meia-risca (U+2013) nem sequencias de dois ou tres hifens como separador em textos, comentarios, documentacao ou interfaces. Prefira virgulas, parenteses, dois-pontos ou ponto final.

## Configurando o Ambiente Local

1. Faca fork ou crie uma branch a partir de `main` usando o padrao:
   * `feat/nome-curto` para novas funcionalidades;
   * `fix/nome-curto` para correcoes de bug;
   * `docs/nome-curto` para documentacao;
   * `chore/nome-curto` para manutencao e CI.
2. Copie `.env.example` para `.env`, suba o PostgreSQL (`docker compose up -d`) e rode `npm ci`.
3. Execute `npx prisma generate`, `npx prisma db push` e `npm run db:seed`.

## Verificacoes Obrigatorias Antes do PR

Todo Pull Request deve passar integralmente nos seguintes comandos sem avisos bloqueantes ou erros:

```bash
npx prisma validate
npx prisma generate
npm run lint
npm run typecheck
npm test
npm run build
```

Se voce estiver em Windows PowerShell, prefira `npx.cmd` e `npm.cmd` para evitar conflitos de politica de execucao.

## Padroes de Codigo e Testes

* **TypeScript estrito:** mantenha tipagem explicita em contratos de API, validacoes com Zod e funcoes de dominio.
* **Regras puras testaveis:** regras de negocio (RBAC, travas financeiras, KPIs, formatadores) devem residir em `src/modules/**` com funcoes puras cobertas por testes unitarios em `tests/`.
* **Novos endpoints:** toda rota em `src/app/api/**` que altere estado deve autenticar a sessao, validar o papel (`Role`), validar entrada com Zod e registrar evento no `AuditLog`.
* **Conventional Commits:** utilize mensagens claras como `feat(tailoring): adicionar filtro de atraso no romaneio`, `fix(rbac): validar trava tripla financeira`, `docs(adr): registrar decisao de impressao a4`.

## Processo de Revisao

1. Preencha o template de Pull Request em `.github/PULL_REQUEST_TEMPLATE.md`.
2. Confirme que o workflow de CI em `.github/workflows/ci.yml` ficou verde.
3. Aguarde revisao tecnica de arquitetura e aderencia as travas de governanca.
