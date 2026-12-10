# 06. Matriz RBAC, Perfis e Travas Duras de Auditoria

## 1. Perfis de Acesso (`Role`)

O **MR. WICK OS** segmenta permissoes em **7 perfis** distintos no enum `Role` do Prisma (`prisma/schema.prisma`), garantindo o principio do menor privilegio e a segregacao de funcoes entre quem vende, quem costura, quem audita e quem paga.

| Perfil (`Role`) | Funcao na Empresa | Acesso Principal |
| :- | :- | :- |
| `DIRECTOR` | Diretoria Executiva / Socio | Visao total, KPIs, trilha `AuditLog`, excecoes, cancelamentos e override executivo auditado |
| `FINANCE` | Gestao Financeira / Controladoria | Liberacao de pagamentos ao atelie, custos, KPIs financeiros e consulta a `AuditLog` |
| `AUDITOR_SALES` | Auditora Comercial (Vendedora Lider / Supervisao) | Vendas, criacao de OS, controle de qualidade e Auditoria 08h00 (com trava anti-autoauditoria) |
| `SALES` | Consultora / Vendedora de Loja | Criacao de OS (Etapa 1), edicao de medidas antes do envio, fotos, WhatsApp 1-clique e entrega final |
| `ONLINE_CRM` | Comercial Online e CRM | Consulta de OS, notificacao WhatsApp ao cliente (Etapa 4) e futuro funil digital/CRM |
| `TAILOR` | Mestre Alfaiate / Atelie | Visualizacao de OSs enviadas, consulta de medidas em cm, Via 3 e registro operacional de retorno |
| `OPERATIONS` | Operacoes e Visual Merchandising | Romaneios, envio/retorno de lote, conferencia fisica na loja e futuras rotinas Konclui |

## 2. Matriz Completa de Permissoes (Fase 1)

Legenda: **Sim** (Permitido), **Condicional** (Permitido sob trava de negocio/auditoria), **Nao** (Bloqueado com HTTP `403`).

| Acao / Recurso | `DIRECTOR` | `FINANCE` | `AUDITOR_SALES` | `SALES` | `ONLINE_CRM` | `TAILOR` | `OPERATIONS` |
| :- | :- | :- | :- | :- | :- | :- | :- |
| Login por PIN (Tablet Loja) | Sim | Sim | Sim | Sim | Sim | Sim | Sim |
| Login Remoto (E-mail e Senha) | Sim | Sim | Nao | Nao | Nao | Nao | Nao |
| Criar OS (Etapa 1) e Upload de Fotos | Sim | Nao | Sim | Sim | Sim | Nao | Sim |
| Editar Medidas/Itens (antes da entrega) | Sim | Nao | Sim | Sim | Nao | Nao | Sim |
| Imprimir 3 Vias, Etiqueta e Romaneio | Sim | Sim | Sim | Sim | Sim | Sim | Sim |
| Gerar Romaneio e Enviar ao Atelie (Etapa 2) | Sim | Nao | Sim | Sim | Nao | Nao | Sim |
| Registrar Retorno do Atelie e Via 3 (Etapa 3) | Sim | Nao | Sim | Sim | Nao | Sim | Sim |
| Realizar Controle de Qualidade (Etapa 4) | Sim | Nao | Sim | Sim | Nao | Nao | Sim |
| Disparar WhatsApp 1-Clique (apos Etapa 4 OK) | Sim | Nao | Sim | Sim | Sim | Nao | Sim |
| Registrar Entrega Final ao Cliente (Etapa 5) | Sim | Nao | Sim | Sim | Nao | Nao | Sim |
| Cancelar OS com Justificativa Obrigatoria | Sim | Sim | Sim | Nao | Nao | Nao | Nao |
| **Deletar OS Fisicamente (`DELETE`)** | **Nao** | **Nao** | **Nao** | **Nao** | **Nao** | **Nao** | **Nao** |
| **Executar Auditoria Diaria 08h00** | Sim | Nao | **Condicional** | Nao | Nao | Nao | Nao |
| **Liberar Pagamento Financeiro ao Atelie** | **Condicional** | **Condicional** | Nao | Nao | Nao | Nao | Nao |
| Visualizar KPIs e Painel de Excecoes | Sim | Sim | Sim | Parcial | Parcial | Nao | Sim |
| Visualizar Trilha de Auditoria (`AuditLog`) | Sim | Sim | Nao | Nao | Nao | Nao | Nao |

## 3. Regras Duras de Auditoria (Hard Locks)

Essas tres regras sao implementadas em `src/modules/core/rbac.ts` como funcoes puras auditadas por testes automatizados e aplicadas em todas as rotas de API correspondentes. Nenhuma configuracao de UI pode contorna-las.

### Regra 1: Proibicao Absoluta de Deletar OS
* **Funcao:** `canDeleteServiceOrder()` retorna sempre `false`.
* **Comportamento na API:** qualquer requisicao `DELETE /api/tailoring/orders/[id]` ou `DELETE /api/tailoring/orders` retorna **HTTP `403`** com mensagem explicita orientando o uso de cancelamento auditado.
* **Motivacao:** impedir apagamento de evidencias de pecas, fotos de defeitos previos, custos de atelie ou historico de retrabalho.

### Regra 2: Trava Anti-Autoauditoria na Auditoria das 08h00
* **Funcao:** `canPerformDailyAudit(actor, order)`.
* **Condicoes:**
  1. `actor.role` deve ser `AUDITOR_SALES` ou `DIRECTOR`.
  2. Se `actor.id === order.sellerId`, a operacao e **bloqueada imediatamente** com retorno `{ allowed: false, reason }` e **HTTP `403`** na API.
* **Mensagem oficial:** *"Regra de auditoria: voce nao pode auditar uma OS da sua propria venda. Solicite a substituta ou diretoria."*
* **Registro:** tentativas bloqueadas tambem podem ser registradas em `AuditLog` para visibilidade gerencial.

### Regra 3: Trava Tripla de Liberacao Financeira
* **Funcao:** `canReleaseFinancePayment(actor, order)`.
* **Condicoes:**
  1. `actor.role` deve ser `FINANCE` ou `DIRECTOR` (caso contrario, HTTP `403`).
  2. Os tres portoes devem estar satisfeitos simultaneamente (caso falte qualquer um, a API retorna **HTTP `422`** com a lista exata em `missingGates`):
     * **Trava 1:** `order.via3SignedReturned === true` (Via 3 fisica devolvida assinada pelo atelie).
     * **Trava 2:** `order.qcStatus === "APPROVED"` (Controle de Qualidade na Etapa 4 aprovado na loja).
     * **Trava 3:** `order.dailyAuditStatus === "OK"` (Auditoria diaria das 08h00 concluida sem pendencias).
* **Motivacao:** eliminar pagamentos em duplicidade, pagamentos de ajustes mal executados ou servicos sem lastro documental (batecao financeira John x Marta).

## 4. Protecao de Sessao e Bloqueio de PIN

* **Cookie Assinado:** `mrwick_session` utiliza `HttpOnly`, `SameSite=Lax`, assinatura HMAC-SHA256 via `AUTH_SECRET` e validacao server-side a cada requisicao protegida.
* **Lockout contra Forca Bruta:** apos 5 tentativas incorretas de PIN, a conta do colaborador e bloqueada automaticamente por 5 minutos (`lockedUntil`), registrando o evento na trilha de auditoria.
