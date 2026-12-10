# 08. Custos, Cronograma por Fases e Plano de Manutencao

## 1. Estimativa de Custos de Infraestrutura (Tier Gratuito vs Escala)

O **MR. WICK OS** foi arquitetado para operar com **custo fixo zero de nuvem (R$ 0,00/mes)** durante a implantacao inicial da Fase 1 em uma loja piloto, escalando de forma previsivel apenas quando o volume de lojas, usuarios ou historico fotografico exigir.

| Componente | Cenario 1: Piloto / Loja Unica (Tier Gratuito) | Cenario 2: Producao Multi-Loja / Escala |
| :- | :- | :- |
| **Hospedagem App (Next.js PWA)** | Vercel Hobby: **R$ 0,00/mes** (ou Docker local) | Vercel Pro: **US$ 20/mes** (~R$ 110 a R$ 120/mes por time) |
| **Banco de Dados (PostgreSQL)** | Supabase Free Tier (500 MB DB, backups diarios basicos): **R$ 0,00/mes** | Supabase Pro (8 GB DB, Point-in-Time Recovery, sem pausa por inatividade): **US$ 25/mes** (~R$ 140 a R$ 150/mes) |
| **Storage de Fotos (Imperfeicoes)** | Supabase Free (1 GB) com compressao Client-Side HTML5 Canvas (~150 KB/foto, suporta ~6.500 fotos) | Supabase Pro (100 GB incluidos) + CDN |
| **Dominio e SSL** | Subdominio gratuito `*.vercel.app` com HTTPS automatico | Dominio `.com.br` (~R$ 40/ano) |
| **CI/CD e Repositorio** | GitHub Free (2.000 min/mes Actions): **R$ 0,00/mes** | GitHub Free / Team |
| **Total Mensal Estimado** | **R$ 0,00 / mes** | **~R$ 250 a R$ 320 / mes** (+ uso eventual OpenAI na Fase 5) |

*Nota operacional importante:* no plano gratuito do Supabase, projetos sem requisicoes por 7 dias podem entrar em pausa. Como a loja opera diariamente (Auditoria 08h00 e marcacoes de OS), o banco permanece ativo naturalmente; adicionalmente, um healthcheck agendado evita hibernacao em feriados prolongados.

## 2. Cronograma Estimado por Fases

O cronograma abaixo considera uma cadencia sustentavel com validacao em loja real ao final de cada fase:

| Fase | Foco Principal | Duracao Estimada | Marcos de Aceitacao |
| :- | :- | :- | :- |
| **Fase 1 (MVP)** | Core + Alfaiataria e Ajustes + Impressao 3 Vias + Travas | **Concluida (Entregue)** | Fluxo 5 etapas, Romaneio, QR Code, trava 08h00, trava tripla financeira, CI verde |
| **Fase 2** | Tarefas (Konclui), CAVABEM, CRM Basico e Estoque Basico | 4 a 6 semanas | Checklists diarios em uso, cadastro unico de cliente vinculado as OSs e acuracidade ativa |
| **Fase 3** | Comercial Presencial/Online, Sob Medida e Noivos, VM e Nuvemshop | 6 a 8 semanas | Pedidos Nuvemshop sincronizados e jornada multi-provas de noivos operacional |
| **Fase 4** | Diretoria, Financeiro (Stone/MP/Phibo), RH, Cultura e Marketing | 6 a 8 semanas | Conciliacao bancaria/POS automatizada e comissionamento auditado |
| **Fase 5** | IA Jarvis e BI Cross-Modulo | 3 a 4 semanas | Resumo matinal automatico para Diretoria e relatorios consolidados |

## 3. Orcamento Estruturado por Etapa (Referencia de Mercado)

Valores referenciais de esforco de engenharia, UX, QA e implantacao para planejamento executivo (podendo variar conforme modelo de contratacao interno, dedicado ou sob demanda):

| Etapa | Escopo Tecnico e Operacional | Peso Estimado do Esforco |
| :- | :- | :- |
| **Etapa 1 (Fase 1 / MVP)** | Arquitetura, Schema Prisma, Auth Hibrida, RBAC, Alfaiataria 5 Etapas, Motor A4 e CI | ~22% do programa total (Concluido) |
| **Etapa 2 (Fase 2)** | Checklists Konclui, registro CAVABEM, base CRM e inventario ciclico | ~20% do programa total |
| **Etapa 3 (Fase 3)** | Paineis comerciais, jornada Sob Medida e Noivos, VM e webhooks Nuvemshop | ~24% do programa total |
| **Etapa 4 (Fase 4)** | Integracao Phibo ERP, Stone/Mercado Pago, Financeiro gerencial e RH/Comissoes | ~22% do programa total |
| **Etapa 5 (Fase 5)** | Orquestracao IA Jarvis, prompts auditaveis e BI executivo multi-unidade | ~12% do programa total |

## 4. Plano de Manutencao, SLA e Backups

### Niveis de Servico (SLA Alvo em Producao)

| Severidade | Exemplo de Ocorrencia | Tempo de Resposta Inicial | Prazo Alvo de Contorno / Correcao |
| :- | :- | :- | :- |
| **Critica (P1)** | Sistema fora do ar, erro de login para toda a loja ou falha bloqueando impressao A4 | Ate 2 horas (horario comercial) | Ate 4 horas |
| **Alta (P2)** | Erro em transicao de etapa, falha de upload de foto ou falha em integracao financeira | Ate 4 horas uteis | Ate 1 dia util |
| **Media (P3)** | Ajuste visual em filtro, duvida operacional ou melhoria de relatorio | Ate 1 dia util | Proxima janela de release semanal |

### Politica de Backups e Continuidade

1. **Banco de Dados (PostgreSQL / Supabase):**
   * Backup automatico diario gerenciado pelo provedor (e `pg_dump` logico semanal exportado para armazenamento seguro em nuvem secundaria).
   * Ao migrar para multi-loja ou volume critico, habilitar **Point-in-Time Recovery (PITR)** no Supabase Pro.
2. **Fotos e Anexos:**
   * Compressao no cliente (HTML5 Canvas) mantem media baixa de armazenamento; copias periodicas do bucket `tailoring-photos` garantem preservacao de evidencias de imperfeicao previa.
3. **Plano de Contingencia no Balcao:**
   * Em caso de queda de internet na loja, o tablet pode usar rede movel 4G/5G com o mesmo PWA; para impressao urgente sem rede, mantenha copias em branco padronizadas em PDF local e registre no sistema assim que a conexao retornar.
4. **Manutencao Preventiva Mensal:**
   * Revisao de logs de erro, atualizacao de dependencias criticas (`npm audit`, patches Next.js/Prisma), verificacao de tamanho da tabela `AuditLog` e teste trimestral de restauracao de backup em ambiente de homologacao.
