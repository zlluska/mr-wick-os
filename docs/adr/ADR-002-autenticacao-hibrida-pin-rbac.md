# ADR-002: Autenticacao Hibrida (PIN Touch em Loja + E-mail/Senha Remoto) e RBAC

* **Status:** Aceita
* **Data:** 2026-12-10
* **Contexto:** Operacao compartilhada em tablet de balcao vs acesso gerencial remoto

## Contexto e Problema

Em uma loja de alfaiataria e moda masculina, multiplas consultoras, operacoes e o mestre alfaiate compartilham um **unico tablet no balcao** durante o expediente. Exigir digitacao repetida de e-mail longo e senha complexa a cada marcacao de OS causaria atrito operacional e levaria a equipe a deixar uma sessao generica aberta (destruindo a rastreabilidade de quem fez cada acao).

Por outro lado, **Diretoria (`DIRECTOR`)** e **Financeiro (`FINANCE`)** frequentemente acessam o sistema remotamente fora da loja e necessitam de credenciais tradicionais mais fortes.

## Decisao

Implementar **Autenticacao Hibrida** combinada com **RBAC de 7 perfis** (`DIRECTOR`, `FINANCE`, `AUDITOR_SALES`, `SALES`, `ONLINE_CRM`, `TAILOR`, `OPERATIONS`):
1. **Modo Balcao (PIN):** tela de selecao rapida do colaborador + teclado numerico touch para PIN de 4 a 6 digitos, permitindo troca de operador em 1 clique (`Trocar Operador (PIN)`).
2. **Modo Remoto (E-mail e Senha):** habilitado apenas para perfis administrativos (`DIRECTOR` e `FINANCE`) que possuem `passwordHash` configurado.
3. **Sessao e Protecao:** cookie `HttpOnly` (`mrwick_session`) assinado via HMAC-SHA256 com `AUTH_SECRET`, hash `bcryptjs` para PINs/senhas e bloqueio temporario de 5 minutos (`lockedUntil`) apos 5 tentativas falhas de PIN.

## Alternativas Consideradas

* **Conta unica compartilhada de loja:** descartada por inviabilizar a trava anti-autoauditoria das 08h00 e a atribuicao individual em `AuditLog`.
* **Login exclusivo por OAuth/E-mail para toda a equipe:** descartado por lentidao no balcao durante picos de atendimento presencial.

## Consequencias

* **Positivas:**
  * Troca de operador em segundos no tablet mantendo rastreabilidade nominal de cada clique.
  * Reducao de superficie de ataque para perfis operacionais (sem acesso remoto por senha).
* **Negativas e Mitigacoes:**
  * PINs de 4 a 6 digitos tem menor entropia que senhas longas; mitigado com rate limit/lockout (5 tentativas bloqueiam por 5 minutos), hash bcrypt e restricao de uso de PIN ao fluxo autenticado de colaboradores ativos da unidade.
