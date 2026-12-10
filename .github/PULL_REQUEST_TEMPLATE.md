## Resumo da Alteracao

Descreva de forma objetiva o que foi alterado, o motivo da mudanca e qual modulo ou regra de negocio foi impactada.

## Tipo de Mudanca

- [ ] Nova funcionalidade (`feat`)
- [ ] Correcao de bug (`fix`)
- [ ] Documentacao ou ADR (`docs`)
- [ ] Refatoracao sem mudanca funcional (`refactor`)
- [ ] Testes ou CI/CD (`test` / `chore`)

## Checklist de Governanca, Auditoria e Qualidade

- [ ] Nenhuma regra dura de auditoria foi violada (proibicao de deletar OS, anti-autoauditoria 08h00, trava tripla financeira, `AuditLog` append-only).
- [ ] Nenhum dado real de cliente, PIN real, senha real ou segredo foi incluido no codigo ou seed (LGPD).
- [ ] `npx prisma validate` e `npx prisma generate` executados com sucesso.
- [ ] `npm run lint` e `npm run typecheck` passaram sem erros.
- [ ] `npm test` passou integralmente e novos cenarios foram cobertos por testes.
- [ ] `npm run build` compilou sem erros.
- [ ] Nenhum travessao (U+2014), meia-risca (U+2013) ou separador com hifens duplos foi inserido.

## Evidencias (Opcional)

Inclua prints de tela (especialmente para templates de impressao A4 ou fluxos visuais) ou trechos de log relevantes.
