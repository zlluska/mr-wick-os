# 09. Seguranca, LGPD, Estrategia de Testes e Propriedade Intelectual

## 1. Plano de Seguranca da Aplicacao

O **MR. WICK OS** adota defesa em profundidade desde a Fase 1:

1. **Autenticacao e Protecao de Credenciais:**
   * PINs (4 a 6 digitos) e senhas sao armazenados exclusivamente como hashes `bcryptjs` (nunca em texto puro).
   * Cookies de sessao (`mrwick_session`) sao marcados como `HttpOnly`, `SameSite=Lax` e assinados com **HMAC-SHA256** utilizando `AUTH_SECRET`.
   * Protecao contra ataque de forca bruta: 5 tentativas invalidas de PIN bloqueiam o usuario por 5 minutos (`lockedUntil`).
2. **Autorizacao Server-Side (RBAC):**
   * Todas as rotas `/api/**` validam a sessao no servidor (`getSessionUser`) e checam permissoes especificas em `src/modules/core/rbac.ts` antes de consultar ou mutar o banco.
   * A interface apenas oculta botoes por conveniencia de UX; a seguranca real reside integralmente no servidor.
3. **Validacao de Entrada e Upload Seguro:**
   * Payloads JSON sao validados com esquemas **Zod** estritos (ex.: quantidade de itens obrigatoriamente entre 1 e 10).
   * Uploads de foto verificam tipo MIME permitido (`image/jpeg`, `image/png`, `image/webp`) e limite maximo de **5 MB**, evitando execucao de arquivos maliciosos.
4. **Integridade de Auditoria:**
   * A trilha `AuditLog` e estritamente *append-only* na aplicacao. Nao existem endpoints de edicao ou exclusao para logs nem para Ordens de Servico.

## 2. Conformidade com a LGPD (Lei n. 13.709/2018)

| Principio LGPD | Implementacao no MR. WICK OS |
| :- | :- |
| **Finalidade e Minimizacao** | Coleta apenas nome, telefone de contato, pecas e medidas estritamente necessarias para execucao do ajuste e aviso de retirada. |
| **Seguranca e Sigilo** | Dados em transito protegidos por HTTPS/TLS; segredos isolados em variaveis de ambiente privadas fora do Git. |
| **Base de Demonstracao Sanitizada** | O repositorio publico (`prisma/seed.ts`) utiliza exclusivamente nomes ficticios, telefones mascarados (`(87) 99999-0000`), e-mails `.demo` e zero fotos reais. |
| **Transparencia e Acesso** | A Via 1 entregue ao cliente registra claramente os itens, medidas, prazos e condicoes de custodia da peca. |
| **Retencao e Anonimizacao (Fases 2 a 4)** | Politica prevista de anonimizacao de dados pessoais (`customerName`, `customerPhone`) mediante solicitacao do titular, preservando dados contabeis/auditoria anonimizados quando exigido por obrigacao fiscal ou auditoria interna. |
| **Prevenao de Vazamento por IA (Fase 5)** | O futuro modulo IA Jarvis enviara apenas agregados ou contextos mascarados para APIs de LLM externas. |

## 3. Estrategia de Testes e Criterios de Aceitacao

A estrategia de qualidade combina verificacao estatica, testes unitarios automatizados via **Vitest** e validacao de build ponta a ponta no GitHub Actions.

### Camadas de Verificacao

1. **Integridade de Dados (`prisma validate` / `prisma generate`):** garante consistencia do schema e geracao limpa do Prisma Client.
2. **Qualidade Estatica (`npm run lint` e `npm run typecheck`):** valida regras ESLint do Next.js e tipagem estrita TypeScript em todo o projeto.
3. **Testes Unitarios de Regras de Negocio (`npm test`):**
   * `tests/rbac-and-audit-locks.test.ts`:
     * Garante que `canDeleteServiceOrder()` retorna sempre `false`.
     * Garante bloqueio anti-autoauditoria na Auditoria 08h00 (`AUDITOR_SALES` tentando auditar OS com `sellerId === actor.id`) e liberacao quando auditada por outra auditora ou `DIRECTOR`.
     * Garante que a trava tripla financeira lista exatamente os itens faltantes (`missingGates`) se faltar `via3SignedReturned`, `qcStatus === APPROVED` ou `dailyAuditStatus === OK`, liberando apenas quando todos os 3 estao conformes e o ator e `FINANCE` ou `DIRECTOR`.
   * `tests/tailoring-kpis.test.ts`:
     * Valida pontualidade, retrabalho, contagem por etapa, atrasos, custos, media de giro e retorno seguro de `0` em divisoes com lista vazia.
   * `tests/tailoring-utils.test.ts`:
     * Valida formatacao `OS-0001` e construcao correta de URLs `https://wa.me/55...` preservando DDD e texto padronizado.
4. **Build de Producao (`npm run build`):** confirma compilacao de todas as paginas App Router e rotas API sem erros de bundling ou SSR.

### Criterios de Aceitacao de Release (Definition of Done)

Uma entrega somente e considerada concluida quando:
* Todos os 6 passos do CI (`prisma validate`, `prisma generate`, `lint`, `typecheck`, `test`, `build`) passam com codigo de saida `0`.
* Os 4 templates A4 (Vias 1, 2, 3 e Etiqueta) mantem legibilidade e enquadramento em pagina A4 sem sobreposicao de campos.
* Nenhuma trava de auditoria foi desabilitada ou flexibilizada.

## 4. Propriedade Intelectual e Portabilidade de Dados

### Propriedade Intelectual do Codigo
* **Codigo do Cliente / Projeto Sob Medida:** salvo acordo contratual especifico em contrario, todo o codigo-fonte desenvolvido especificamente para a operacao **MR. WICK OS**, incluindo schema de banco, regras de negocio e identidade visual aplicada, pertence integralmente ao contratante apos quitacao da respectiva etapa, mantendo-se as licencas open-source dos frameworks de base (Next.js MIT, Prisma Apache-2.0, Tailwind MIT, Vitest MIT).
* **Uso em Portifolio:** a versao publica demonstrativa e mantida exclusivamente com dados ficticios e sanitizados, sem expor faturamento real, carteira de clientes ou segredos comerciais.

### Soberania e Exportacao de Dados (Anti Lock-in)
* Todos os dados residem em **PostgreSQL padrao**, sem formatos proprietarios fechados.
* A qualquer momento, o proprietario pode extrair a base integral via `pg_dump` (SQL padrao), exportar tabelas de `ServiceOrder`, `ServiceOrderItem` e `AuditLog` para **CSV/JSON** via scripts ou consultas diretas e baixar todas as imagens originais do bucket `tailoring-photos` sem custo de resgate ou dependencia de fornecedor unico.
