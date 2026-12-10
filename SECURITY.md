# Politica de Seguranca (MR. WICK OS)

## Versoes Suportadas

| Versao / Fase | Suporte de Seguranca | Observacoes |
| :- | :- | :- |
| Fase 1 (MVP Core + Alfaiataria) | Ativo | Branch `main` com correcoes continuas |
| Releases anteriores de desenvolvimento | Sem suporte | Atualize para `main` |

## Como Reportar uma Vulnerabilidade

Caso identifique uma falha de seguranca, bypass de RBAC, exposicao de credenciais, falha de autenticacao ou risco de integridade da trilha de auditoria:

1. **Nao abra uma Issue publica** descrevendo o exploit ou detalhes reproduziveis.
2. Envie um relato privado aos mantenedores do repositorio (ou utilize o recurso **Private Vulnerability Reporting / Security Advisories** do GitHub, quando habilitado).
3. Inclua no relato:
   * Descricao clara do vetor de ataque ou vulnerabilidade;
   * Passos minimos para reproducao em ambiente local/demo;
   * Impacto estimado (confidencialidade, integridade de auditoria, disponibilidade);
   * Sugestao de mitigacao, se houver.

Nos comprometemos a acusar o recebimento em ate 48 horas uteis e fornecer avaliacao inicial em ate 5 dias uteis.

## Praticas Obrigatorias de Seguranca no Repositorio

* **Segredos e Variaveis de Ambiente:** `AUTH_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY` e credenciais de integracoes futuras nunca devem ser versionados. Apenas `.env.example` com placeholders deve existir no Git.
* **Autenticacao e Sessao:** cookies de sessao usam `HttpOnly`, assinatura HMAC-SHA256 e bloqueio temporario (lockout de 5 minutos apos 5 tentativas falhas de PIN).
* **Trilha de Auditoria Imutavel:** alteracoes em `AuditLog` sao estritamente *append-only* na camada de aplicacao e devem ser protegidas por politicas de banco em producao.
* **Privacidade e LGPD:** o seed publico contem exclusivamente dados ficticios e sanitizados. Fotos e dados operacionais reais devem residir apenas em infraestrutura privada com controle de acesso.
