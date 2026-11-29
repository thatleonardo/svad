# Registro de Utilização da Inteligência Artificial

## 1. Introdução

Este registro documenta como a equipe usou ferramentas de Inteligência Artificial na **Macro Entrega 3 — Desenvolvimento, Integração e Garantia da Qualidade** do SVAD. Para cada etapa estão anotados os prompts mais relevantes (resumidos, junto com o contexto que já estava nos arquivos do projeto), o que a IA produziu, as intervenções humanas e as decisões técnicas adotadas.

O registro também retoma, de forma resumida, o uso de IA nas Macro Entregas 1 e 2, porque elas definiram o contexto que orientou a implementação.

### 1.1 Ferramentas utilizadas

| Ferramenta | Tipo | Uso nesta entrega |
|---|---|---|
| **Claude Code** (Anthropic), no aplicativo desktop | Agente de codificação com acesso ao terminal, aos arquivos do projeto e a um navegador embutido | Planejamento, geração e refatoração de código, execução de testes, investigação de defeitos, testes manuais no navegador, commits e documentação |
| **GitHub CLI** (`gh`) | Linha de comando | Criação do repositório e publicação, operadas pelo agente com autorização do usuário |
| **GitHub Actions** | CI | Validação automática (lint, testes, build e Docker) a cada push |

O GitHub Copilot, previsto no Plano de Utilização de IA para as Fases 3 e 4, **não foi usado nesta entrega**: o agente cobriu a geração de código. Ele pode entrar na Fase 4 para ajustes pontuais.

### 1.2 Princípios seguidos

Os princípios vêm do Plano de Utilização de IA (Macro Entrega 1):

1. **A IA propõe, a equipe decide.** Escopo, arquitetura, publicação e autoria dos commits foram aprovados pelo usuário antes da execução.
2. **Nada entra sem verificação.** Todo código gerado passou por compilação, lint, testes automatizados, inspeção no navegador (telas) e pelo teste de fumaça dos contêineres no CI.
3. **Nenhum dado pessoal real.** O cenário de demonstração e os testes usam apenas dados fictícios (CPFs gerados pelo algoritmo de dígitos verificadores).
4. **Transparência.** Os defeitos encontrados no código gerado foram registrados e corrigidos em commits identificados (DEF-01 a DEF-12).

## 2. Como a IA foi orientada

### 2.1 Contexto persistente

Antes do código, a equipe pediu que o agente criasse arquivos de contexto do projeto: `.claude/CLAUDE.md` e `.claude/contexto/*.md`. Eles registram o escopo, as fases, os prazos, as decisões e as regras de trabalho, como "manter coerência entre artefatos" e "não usar dados pessoais reais". Assim, cada nova sessão com a IA começa com o mesmo contexto, sem depender da memória da conversa.

**Prompt (resumo):** gerar, em `.claude/`, arquivos Markdown com escopo, fases, prazos, decisões já tomadas e regras de trabalho, para que as sessões seguintes retomem o projeto do ponto certo.

### 2.2 Prompt de abertura da Fase 3 e perguntas de esclarecimento

Antes deste prompt, a equipe já tinha preparado o contexto do agente: os arquivos de `.claude/` (seção 2.1), os artefatos aprovados das Fases 1 e 2 e os enunciados das Macro Entregas 3 e 4. Por isso o prompt de abertura foi direto e se apoiou nesse material. Em resumo, ele definia:

- **Contexto:** Documento de Arquitetura (ADR-01 a ADR-08), Modelo de Dados e Product Backlog com as releases R1 a R4 como referência de implementação.
- **Tarefa:** criar o repositório público com o código do MVP e os documentos exigidos na Macro Entrega 3, com entrega em 03/12.
- **Restrições:** seguir a stack e as decisões do Documento de Arquitetura, manter coerência com os artefatos anteriores, commits no nome da equipe, uso de IA documentado neste registro e nenhum dado pessoal real.
- **Forma de trabalho:** antes de implementar, levantar dúvidas com opções e apresentar o escopo para aprovação.

O prompt juntava contexto (as fases anteriores), restrições (autoria, repositório público) e um pedido explícito de plano antes da execução. A IA fez perguntas de esclarecimento com opções:

| Pergunta da IA | Opções oferecidas | Decisão da equipe |
|---|---|---|
| O Docker não está instalado; como rodar o banco? | PostgreSQL local · instalar Docker · PostgreSQL na nuvem | **Docker**, para seguir a arquitetura e facilitar a instalação pelo professor |
| Quanto implementar até 03/12? | MVP completo · núcleo + painéis básicos | **MVP completo** (Must + Should) |

### 2.3 Decomposição do problema

A IA propôs dividir a implementação nas **releases do Product Backlog** (R1 a R4), cada uma numa branch `feature/*` integrada em `develop` por merge, como define o `CONTRIBUTING.md`:

| Branch | Conteúdo | Itens do backlog |
|---|---|---|
| `feature/PB-01-02-17-base` | Modelo de dados, migrações, seed, autenticação, RBAC, docentes, catálogo, importação | PB-01, PB-02, PB-04, PB-17 |
| `feature/PB-03-05-06-07-11-alocacao` | Engine de conflitos, alocação com validação, unificação, pendências, professor | PB-03, PB-05, PB-06, PB-07, PB-11 |
| `feature/PB-08-09-10-12-13-secretaria-gestao` | Secretaria, auditoria e dashboard | PB-08, PB-09, PB-10, PB-12, PB-13 |
| `feature/PB-14-15-ia-concorrencia` | Motor de sugestão, fila assíncrona, worker, WebSocket | PB-14, PB-15 |
| `feature/web-interface` | As telas dos quatro perfis | — |
| `feature/infra-testes` | Docker, CI, testes e documentação de qualidade | — |

O plano foi aprovado com dois ajustes do usuário: autoria dos commits e liberdade para refinar o visual dos protótipos.

## 3. Registro de prompts relevantes

| # | Etapa | Prompt (resumo) | O que a IA produziu | Intervenção humana / decisão |
|---|---|---|---|---|
| 1 | Fase 2 | Analisar o enunciado da Fase 2 (imagem) e propor a ordem de produção dos artefatos exigidos | Análise do enunciado e plano dos 5 artefatos | Equipe enviou o dossiê da Fase 1 e os 5 Markdown originais |
| 2 | Fase 1/2 | Revisar os artefatos da Fase 1 contra o enunciado, corrigir as lacunas e, a partir deles, produzir os artefatos da Fase 2 seguindo o plano aprovado | Lacunas encontradas (RNFs, ferramentas de IA, tecnologias); artefatos revisados; arquitetura, diagramas, modelo de dados e protótipos | Interpretação da RN-002 (conflito com oferta não homologada é registrado, não impedido) aceita pela equipe |
| 3 | Fase 2 | Padronizar o layout dos PDFs no formato acadêmico (ABNT): capa, sumário paginado, legendas e numeração | Gerador de PDF em padrão ABNT (capa, sumário paginado, legendas) | Equipe pediu vários ajustes: tirar referências, "Fonte: elaborado pelos autores", menções a protótipo HTML e a URL do GitHub |
| 4 | Fase 3 | Prompt de abertura (seção 2.2) | Perguntas com opções e escopo detalhado | Escolhas registradas na seção 2.2 |
| 5 | Fase 3 | Aprovar o escopo com ajustes: autoria dos commits pelo usuário do GitHub com e-mail *noreply*; liberdade para refinar o visual dos protótipos, mantendo o Documento de Arquitetura como referência | Configuração local do git; implementação por releases | Autoria ajustada; visual refinado mantendo as telas da Fase 2 |
| 6 | Fase 3 | (interno ao agente) Roteiros de verificação da R2, R3 e R4 contra a API local | Scripts que exercitam os fluxos (choque, unificação, homologada, concorrência, IA) | Os resultados revelaram DEF-02, DEF-03 e DEF-04 |
| 7 | Fase 3 | (interno ao agente) Investigação dos testes de integração que não terminavam | Bisseção por módulo, instrumentação dos *hooks* de encerramento | Causa real (DEF-06) diferente da primeira hipótese; ver seção 5 |

## 4. Validação do código gerado

O código gerado pela IA foi validado em cinco camadas. Os números são da execução de 28/11/2026, detalhada no `TestCasePlan.md`.

| Camada | Como | Resultado |
|---|---|---|
| Tipos | `tsc --noEmit` na API e na web | Sem erros |
| Lint | ESLint + typescript-eslint | 0 problemas (5 corrigidos durante a entrega) |
| Testes unitários | Jest / Vitest | 47 testes (shared, API, web) |
| Testes de integração | Jest + Supertest + PostgreSQL real | 24 casos (CT-01 a CT-20), estáveis em execuções repetidas |
| Inspeção no navegador | Agente operando o navegador embutido com as contas de demonstração | Todas as telas dos 4 perfis conferidas; DEF-05, DEF-10, DEF-11 e DEF-12 encontrados |
| Contêineres | Job `docker` do CI: `docker compose up` completo + teste de fumaça | 5 serviços saudáveis após corrigir o DEF-09 |

### 4.1 Erros, inconsistências e vulnerabilidades encontrados no código gerado

| Defeito | O que a IA gerou de errado | Como foi detectado | Correção |
|---|---|---|---|
| **DEF-01** (segurança/LGPD) | O mascaramento de CPF ficava num interceptor de resposta, mas os **erros** não passam por interceptores: o CPF completo vazava no erro "Docente já cadastrado" | Teste manual do fluxo de CPF duplicado | Máscara aplicada também no filtro global de erros; teste de regressão no CT-03 |
| **DEF-02** (usabilidade) | Ao mudar a composição de um conflito, a engine fechava e reabria o conflito, gerando notificações repetidas | Roteiro de verificação da R2 | Refatoração: a reconciliação atualiza o conflito existente |
| **DEF-03** (funcional) | O mesmo interceptor convertia o arquivo de exportação em JSON | Roteiro da R3 | Arquivos passam direto; teste unitário de regressão |
| **DEF-04** (funcional) | Uso incorreto de `ParseIntPipe({ optional: true })`: parâmetro ausente gerava 400 | Roteiro da R3 | Conversão própria com valor padrão |
| **DEF-05** (interface) | Grid sem `min-width: 0` fazia o painel da IA transbordar | Inspeção visual no navegador | Classes ajustadas |
| **DEF-06** (confiabilidade) | Encerramento da API travava com o Redis fora do ar | Testes que não terminavam | `fecharRedis()` com desconexão e tempo limite |
| **DEF-07** (interface/teste) | Ordenação das aulas instável (empate de `criadoEm`) | Falha intermitente ao repetir a suíte | Desempate por `id` |
| **DEF-08** (confiabilidade) | Verificação assíncrona sobrevivia ao encerramento e causava *deadlock* | Erro 40P01 ao repetir a suíte | Timers cancelados e execuções aguardadas ao encerrar |
| **DEF-09** (implantação) | Dockerfiles gerados sem considerar que o `postinstall` da raiz roda no `npm ci` e que o `tsconfig` da API estende o da raiz | Job `docker` do CI (não havia Docker local) | Ordem de cópia corrigida e `tsconfig.base.json` incluído (PR #1) |
| **DEF-10** (interface) | Número do chamado repetido no motivo exibido na auditoria | Teste manual no navegador | Exibição condicional |
| **DEF-11** (interface) | Aviso quebrado em colunas, códigos e horários quebrando no hífen, botão escondido pela rolagem | Teste manual no navegador | Layout ajustado e tabela compactada |
| **DEF-12** (funcional) | Data de inativação exibida em UTC (dia seguinte depois das 21h) | Teste manual no navegador | Formatador de instantes no fuso local + teste de regressão |

**Lição:** a maioria dos defeitos (DEF-02, DEF-06, DEF-07, DEF-08, DEF-09) só apareceu ao **executar o sistema, repetir os testes ou rodar o ambiente real de contêineres**. Revisar o código por leitura não teria encontrado esses defeitos. Isso confirma a regra 2 do Plano de IA.

### 4.2 Verificações de segurança

| Item | Verificação |
|---|---|
| Autenticação | JWT de 15 min + refresh em cookie `HttpOnly`/`SameSite=Strict`; senhas com Argon2id; bloqueio após 5 tentativas (CT-01) |
| Autorização | RBAC por rota e escopo por curso testados com perfis errados (CT-02, CT-12, CT-15) |
| SQL injection | Consultas via Prisma; o SQL bruto usa *template* parametrizado (`$queryRaw\`…${id}\``) |
| Upload | Limite de 10 MB e validação linha a linha da planilha |
| Auditoria | `UPDATE`/`DELETE` bloqueados por trigger no banco, verificado no CT-13 |
| LGPD | CPF mascarado inclusive em erros (DEF-01); o motor de IA não recebe dados pessoais |
| Segredos | `.env` fora do Git; segredo JWT por variável de ambiente |

## 5. Hipótese errada da IA e correção pela investigação (DEF-06)

Este caso mostra por que a supervisão humana e a verificação empírica são necessárias.

1. **Sintoma:** os testes de integração passavam, mas o processo não terminava.
2. **Primeira hipótese da IA:** o servidor WebSocket (Socket.IO 4.8) não fechava junto com o HTTP. A IA escreveu um adaptador WebSocket próprio. **O problema continuou.**
3. **Segunda hipótese:** os *hooks* de ciclo de vida dentro do gateway travavam o encerramento. A IA separou a assinatura do Redis num *provider* próprio. **O problema continuou.**
4. **Investigação:** com instrumentação de cada `onModuleDestroy`, a IA viu que a conexão Redis existia e estava "reconectando", embora o `REDIS_URL` não estivesse no terminal.
5. **Causa real:** o **Prisma carrega automaticamente o `.env`**, que tem `REDIS_URL`. Sem Redis rodando, o `quit()` do ioredis espera a reconexão para sempre.
6. **Decisão:** o adaptador WebSocket da hipótese 1 foi **descartado** (código desnecessário). A separação da hipótese 2 foi mantida por ser um design melhor (responsabilidade única), e a correção real (`fecharRedis`) foi aplicada.

O defeito também existia em produção: um `docker compose stop` ficaria esperando o tempo limite até matar o processo à força.

## 6. Refatorações e aprimoramentos

| Refatoração | Motivo |
|---|---|
| Reconciliação de conflitos atualiza em vez de recriar (DEF-02) | Identidade estável do conflito e menos notificações |
| Assinante Redis separado do gateway WebSocket | Responsabilidade única: o gateway só entrega mensagens |
| Seed transformado em função `popular()` reutilizável, com prazos relativos à data atual | Reuso nos testes de integração; demonstração funciona em qualquer data |
| Retirada da checagem de versão sem efeito no autosave | Código morto gerado pela IA |
| Formatadores de data separados (datas puras × instantes) | DEF-12: a IA usou o mesmo formatador para os dois tipos de dado |
| `Horario` (objeto de valor) com `deMinutos`, `duracao`, `inicio`, `fim` | Uma única fonte da regra de sobreposição para engine, disponibilidade e IA |

## 7. Integração de componentes de ferramentas diferentes

| Integração | Como foi resolvida |
|---|---|
| NestJS + Prisma + PostgreSQL | Migrações geradas por `prisma migrate diff` e completadas à mão com *checks*, índices parciais e triggers do `schema.sql` da Fase 2 |
| Pacote `@svad/shared` em CommonJS (API) e ESM (Vite) | Build CommonJS para a API; *alias* para o código-fonte no Vite |
| API ↔ worker ↔ WebSocket | BullMQ para a fila e Redis pub/sub para levar as notificações do worker até o gateway; sem Redis, tudo roda no próprio processo |
| Ambiente sem Docker/WSL | PostgreSQL embutido (`embedded-postgres`), usado **só** nos testes locais; a validação dos contêineres ficou no CI |
| Front React ↔ API | Proxy do Vite em desenvolvimento e Nginx em produção, incluindo o *upgrade* WebSocket |
| Documentação | Markdown + Mermaid → PDF por script (Python + Edge headless + PyMuPDF), o mesmo pipeline das Fases 1 e 2 |

## 8. Decisões técnicas adotadas

| Decisão | Justificativa |
|---|---|
| Seguir exatamente a stack do Documento de Arquitetura | Coerência com a Macro Entrega 2 (ADR-01 a ADR-08) |
| Motor de IA determinístico + ranqueamento (sem LLM) | ADR-06: uma sugestão nunca gera conflito; é explicável e não expõe dados pessoais. Verificado nos testes CT-U05 |
| Bloqueio `SELECT … FOR UPDATE` por docente + verificação assíncrona | ADR-04: comprovado no CT-11 com duas gravações simultâneas |
| Commits com o usuário GitHub e e-mail *noreply* | Pedido explícito do usuário; o uso de IA fica documentado neste registro |
| Validar o Docker no CI em vez de localmente | A máquina não tinha WSL 2; o job `docker` sobe o ambiente completo e faz o teste de fumaça |

## 9. Limitações e próximos passos

- A instalação do WSL 2, necessária ao Docker Desktop, depende de reinicialização e ficou com a equipe. Até lá, o `docker compose` é validado pelo CI, que já passa com os 5 serviços saudáveis.
- Para a Macro Entrega 4: implantação, teste de carga (RNF-011), testes ponta a ponta no navegador e o Relatório de Utilização de IA, que consolida este registro com as Fases 1 a 4.
- O diário contínuo de prompts segue em `docs/ia/registro-de-prompts.md`.

## 10. Aplicação da Inteligência Artificial neste artefato

Este registro foi redigido pela IA a partir do histórico real da sessão (prompts, saídas de terminal, commits e defeitos). As decisões e intervenções registradas foram tomadas pela equipe ao longo da conversa. A avaliação crítica do uso da IA está nas seções 4 e 5.
