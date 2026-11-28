# Documento de Arquitetura de Software

## 1. Introdução

### 1.1 Objetivo
Este documento descreve a arquitetura proposta para o SVAD: o estilo arquitetural, os componentes e módulos, as tecnologias escolhidas, as integrações e as decisões técnicas, com as respectivas justificativas. Ele orienta a implementação (Macro Entrega 3).

### 1.2 Requisitos que mais influenciam a arquitetura (drivers)

| Driver | Origem | Impacto na arquitetura |
|---|---|---|
| Validação de conflito em ≤ 1,5 s | RNF-001 | Validação no back-end, consulta indexada, sem processamento pesado no caminho síncrono |
| Concorrência entre coordenadores | RN-004, RNF-003 | Bloqueio por docente na transação + verificação assíncrona de segurança |
| Notificações em tempo real a vários cursos | RN-012, RNF-013 | Canal WebSocket com salas por usuário |
| Auditoria imutável | RN-007, RNF-007 | Tabelas somente-inclusão, protegidas no próprio banco |
| Perfis com permissões diferentes | RNF-004 | RBAC centralizado no back-end |
| Dados pessoais (CPF) | RNF-006 | Mascaramento, menor exposição possível, IA sem dados pessoais |
| Equipe pequena e prazo acadêmico | Restrição de projeto | Arquitetura simples, uma linguagem só (TypeScript) de ponta a ponta |

## 2. Visão geral da solução

### 2.1 Contexto (C4: nível 1)

```mermaid
flowchart LR
  coord([Coordenador de Curso])
  prof([Professor])
  sec([Secretaria Acadêmica])
  gest([Gestão Acadêmica])
  svad[["<b>SVAD</b><br/>Plataforma web de alocação<br/>docente sem conflitos"]]
  sap[(Sistema Acadêmico<br/>Principal)]
  cham[Plataforma de Chamados<br/>da instituição]
  mail[Servidor de E-mail<br/>SMTP]

  coord -- monta grade, resolve conflitos, homologa --> svad
  prof -- disponibilidade e agenda --> svad
  sec -- consulta, exporta, aponta divergências --> svad
  gest -- prazos, dashboard, auditoria --> svad
  sap -- exportação CSV/XLSX de cursos, disciplinas e ofertas --> svad
  svad -- link para abrir chamado --> cham
  svad -- notificações por e-mail --> mail
```

O SVAD **não escreve** no sistema acadêmico principal: a Secretaria continua registrando lá as ofertas homologadas que consulta e exporta do SVAD (fora do escopo do MVP).

### 2.2 Contêineres (C4: nível 2)

```mermaid
flowchart TB
  user([Usuários<br/>navegador])
  subgraph svad [SVAD]
    web["<b>Aplicação Web (SPA)</b><br/>React + TypeScript + Vite"]
    api["<b>API</b><br/>NestJS (Node.js + TypeScript)<br/>REST + WebSocket"]
    worker["<b>Worker</b><br/>NestJS + BullMQ<br/>jobs assíncronos"]
    db[("<b>PostgreSQL 16</b><br/>dados + auditoria")]
    redis[("<b>Redis</b><br/>filas e pub/sub")]
  end
  smtp[Servidor SMTP]

  user -- HTTPS --> web
  web -- REST/JSON + WebSocket --> api
  api -- Prisma ORM --> db
  api -- enfileira jobs / publica eventos --> redis
  worker -- consome jobs --> redis
  worker -- lê/grava --> db
  worker -- publica notificações --> redis
  redis -- eventos --> api
  worker -- e-mails --> smtp
```

| Contêiner | Responsabilidade |
|---|---|
| **Aplicação Web (SPA)** | Telas dos quatro perfis, autosave, central de pendências, exibição de conflitos e sugestões; nenhuma regra de negócio crítica fica só no front-end |
| **API** | Autenticação, RBAC, regras de negócio, validação síncrona de conflitos, motor de sugestão (IA 1), WebSocket de notificações |
| **Worker** | Verificação assíncrona de concorrência (PB-15), importação de arquivos grandes, envio de e-mails, recálculo de pesos da IA |
| **PostgreSQL** | Fonte única da verdade; integridade (chaves, restrições, *triggers* de auditoria) |
| **Redis** | Fila de jobs (BullMQ) e pub/sub para distribuir notificações entre instâncias da API |

## 3. Estilo arquitetural

**Monólito modular em camadas**, com front-end SPA separado e um processo *worker* que usa a mesma base de código.

- **Modular:** o back-end é dividido em módulos de domínio (seção 4) com fronteiras claras. Um módulo só acessa outro pela interface pública (serviço) dele, nunca pelas tabelas.
- **Em camadas, dentro de cada módulo:** `controller` (HTTP/WebSocket) → `service` (regras de negócio) → `repository` (acesso a dados via Prisma).
- **Orientado a eventos internamente:** ações importantes publicam eventos de domínio (`AlocacaoCriada`, `ConflitoDetectado`, `OfertaHomologada`...), consumidos por notificações, auditoria e IA sem acoplamento direto.

### 3.1 Alternativas consideradas

| Alternativa | Prós | Contras | Decisão |
|---|---|---|---|
| **Microsserviços** | Escala e deploy independentes | Complexidade operacional, transações distribuídas (a validação de conflito precisa de consistência forte), excessivo para uma equipe de 2 pessoas | Rejeitada |
| **Monólito sem módulos** | Mais rápido no início | Vira código acoplado e difícil de manter | Rejeitada |
| **Serverless (funções)** | Sem servidor para manter | WebSocket e bloqueios transacionais ficam complicados; *cold start* ameaça o RNF-001 | Rejeitada |
| **Monólito modular** | Simples de operar, consistência forte com uma transação, permite extrair módulos depois | Escala como uma unidade | **Escolhida** |

## 4. Componentes e módulos

```mermaid
flowchart LR
  subgraph front [Aplicação Web]
    direction TB
    f1[Área do Coordenador]
    f2[Área do Professor]
    f3[Área da Secretaria]
    f4[Área da Gestão]
    f5[Central de Notificações]
  end
  subgraph back [API — módulos]
    direction TB
    auth[Auth & RBAC]
    imp[Importação]
    doc[Docentes]
    cat[Catálogo<br/>cursos/disciplinas/ofertas]
    sem[Semestres & Prazos]
    disp[Disponibilidade]
    aloc[Alocação]
    conf[Engine de Conflitos]
    ia[Motor de Sugestão IA]
    sec[Secretaria]
    aud[Auditoria]
    notif[Notificações]
  end
  f1 --> aloc
  f1 --> doc
  f2 --> disp
  f3 --> sec
  f4 --> sem
  f4 --> aud
  f5 <--> notif
  aloc --> conf
  conf --> ia
  aloc --> cat
  aloc --> doc
  aloc --> disp
  sec --> cat
  sec --> aud
  conf --> notif
  sec --> notif
```

| Módulo | Responsabilidade | Requisitos |
|---|---|---|
| **Auth & RBAC** | Login, emissão de tokens, papéis e escopo (coordenador × cursos) | RF-024, RNF-004, RNF-005 |
| **Importação** | Ler CSV/XLSX do sistema principal, validar, criar/atualizar disciplinas e ofertas (*upsert* pelo código), gerar relatório | RF-001, PB-01 |
| **Docentes** | Cadastro por CPF, ID automático, vínculo a cursos, inativação | RF-002, RF-007, RF-014 |
| **Catálogo** | Cursos, disciplinas, ofertas e máquina de estados da oferta | RN-001, RF-006 |
| **Semestres & Prazos** | Semestre ativo, prazos de disponibilidade e de alocação | RF-016 |
| **Disponibilidade** | Matriz do professor e solicitações fora do prazo | RF-008, RF-009, RF-021 |
| **Alocação** | Criar/editar/remover alocações, autosave, unificação de turmas, homologação | RF-003 a RF-006 |
| **Engine de Conflitos** | Detectar sobreposição de horários por docente; abrir/fechar conflitos; verificação assíncrona | RN-002 a RN-004, RN-012 |
| **Motor de Sugestão (IA 1)** | Gerar e ranquear horários alternativos | RF-019 |
| **Secretaria** | Consulta e exportação de homologados, apontamentos de divergência | RF-011 a RF-013, RF-022 |
| **Auditoria** | Histórico de status, log de acesso da Secretaria, consultas da Gestão | RN-007, RF-017, RF-018 |
| **Notificações** | Persistir notificações, enviar via WebSocket e e-mail, contagem de pendências | RF-004, RF-025 |

**Componentes transversais:** validação de entrada (DTOs com `class-validator`), tratamento global de erros, logger estruturado, mascaramento de CPF, configuração por variáveis de ambiente.

## 5. Tecnologias, frameworks e serviços

| Camada | Tecnologia | Justificativa |
|---|---|---|
| Linguagem | **TypeScript** (front e back) | Uma linguagem para toda a equipe; tipagem reduz erros; tipos compartilhados entre front e back |
| Front-end | **React 18 + Vite** | Ecossistema maduro, componentes reutilizáveis para a grade e os status |
| UI | **Tailwind CSS + shadcn/ui** | Componentes acessíveis prontos (modal, tooltip, popover), estilo consistente |
| Estado/dados (front) | **TanStack Query** + React Router | Cache e sincronização com a API; autosave com *mutations* e *debounce* |
| Back-end | **NestJS 10 (Node.js 20 LTS)** | Estrutura modular nativa (módulos, injeção de dependência), alinhada ao estilo escolhido |
| ORM | **Prisma** | Esquema declarativo, migrações versionadas, tipos gerados a partir do banco |
| Banco de dados | **PostgreSQL 16** | Transações ACID, bloqueio de linha (`SELECT … FOR UPDATE`), restrições e *triggers* para a auditoria, JSONB |
| Tempo real | **Socket.IO** (WebSocket) | Reconexão automática; salas por usuário e por curso |
| Filas | **BullMQ + Redis 7** | Jobs com *retry* para a verificação de concorrência, importação e e-mail |
| Autenticação | **JWT** (access + refresh em cookie `HttpOnly`) + **Argon2** | Padrão de mercado; hash de senha resistente a força bruta |
| Documentação da API | **OpenAPI/Swagger** (gerado pelo NestJS) | Contrato entre front e back sempre atualizado |
| Testes | **Jest** (unidade/integração), **Supertest** (API), **Playwright** (ponta a ponta), **k6** (carga) | Cobrir regras de negócio, RNF-001 e RNF-003 |
| Infraestrutura | **Docker + Docker Compose** | Mesmo ambiente para todos os integrantes; sobe banco e Redis com um comando |
| CI | **GitHub Actions** | Lint, testes e build a cada Pull Request |
| Hospedagem (proposta) | Render ou Railway (contêineres + PostgreSQL + Redis gerenciados) | Planos gratuitos/educacionais, deploy a partir do GitHub |

## 6. Interfaces e integrações

### 6.1 Entre front-end e API (REST)

Prefixo `/api/v1`, JSON, autenticação por token. Principais recursos:

| Método e rota | Uso | Perfil |
|---|---|---|
| `POST /auth/login`, `POST /auth/refresh` | Autenticação | Todos |
| `GET /ofertas?cursoId&semestreId&status` | Grade do curso | Coordenador |
| `POST /ofertas/{id}/alocacoes` | Criar alocação (valida conflito) | Coordenador |
| `PATCH /alocacoes/{id}` | Editar alocação (autosave) | Coordenador |
| `POST /alocacoes/{id}/unificacao` | Confirmar unificação de turmas | Coordenador |
| `GET /conflitos/{id}/sugestoes` | Sugestões da IA | Coordenador |
| `POST /ofertas/{id}/homologacao` | Homologar | Coordenador |
| `GET /docentes?cpf=` / `POST /docentes` / `POST /docentes/{id}/vinculos` | Busca, cadastro e vínculo | Coordenador |
| `PATCH /docentes/{id}/inativacao` | Inativar | Secretaria |
| `PUT /me/disponibilidade` / `POST /me/solicitacoes` / `GET /me/agenda` | Área do professor | Professor |
| `GET /secretaria/cursos/{id}/homologadas` / `GET …/exportacao` | Consulta e exportação (gera log) | Secretaria |
| `POST /ofertas/{id}/apontamentos` | Divergência cadastral | Secretaria |
| `GET /gestao/dashboard`, `/gestao/auditoria`, `POST /semestres` | Governança | Gestão |
| `POST /importacoes` | Upload da carga inicial | Gestão |

Erros seguem um formato único: `{ "codigo": "CONFLITO_HOMOLOGADO", "mensagem": "...", "detalhes": {...} }`. Os códigos de erro são usados pelo front-end para abrir o modal certo (unificação, chamado, conflito).

### 6.2 Tempo real (WebSocket)

Ao conectar, o usuário entra na sala `usuario:{id}`. Eventos emitidos pela API: `notificacao.nova`, `conflito.aberto`, `conflito.resolvido`, `oferta.status`, `pendencias.contagem`.

### 6.3 Integrações externas

| Sistema | Tipo | Detalhes |
|---|---|---|
| Sistema Acadêmico Principal | Importação de arquivo (CSV/XLSX), com API como evolução | *Upsert* pelo código da disciplina; relatório de linhas rejeitadas |
| Plataforma de Chamados | Link com parâmetros (sem integração de dados) | Aberto quando a alocação esbarra em oferta homologada (RN-002/RN-006) |
| SMTP institucional | Envio de e-mail (worker) | Notificações por e-mail (PB-18) |

## 7. Fluxo crítico: validação de conflito

```mermaid
flowchart TD
  A[Coordenador define dia/horário] --> B[API: abre transação e bloqueia<br/>o docente com SELECT FOR UPDATE]
  B --> C{Docente ativo?}
  C -- não --> X1[Recusa: DOCENTE_INATIVO]
  C -- sim --> D[Busca alocações do docente no semestre<br/>com horário sobreposto no mesmo dia]
  D --> E{Há sobreposição?}
  E -- não --> OK[Grava alocação; status da oferta<br/>= Rascunho ou pronta para homologar]
  E -- sim --> F{Mesmo curso e<br/>mesma disciplina?}
  F -- sim --> G[Retorna UNIFICACAO_NECESSARIA<br/>front abre modal RN-003]
  F -- não --> H{Outra oferta<br/>homologada?}
  H -- sim --> X2[Recusa: CONFLITO_HOMOLOGADO<br/>orienta abrir chamado]
  H -- não --> I[Grava alocação, abre Conflito,<br/>ofertas → Em Conflito]
  I --> J[Evento ConflitoDetectado:<br/>notifica coordenadores e docente;<br/>IA calcula sugestões]
  OK --> K[Commit + job de verificação<br/>assíncrona em 2 s]
  J --> K
```

**Por que bloquear o docente?** Duas transações que alocam o **mesmo docente** em paralelo passam a ser executadas uma depois da outra: a segunda já enxerga a alocação da primeira. Transações de docentes diferentes não se bloqueiam, então o desempenho não é afetado. A verificação assíncrona (PB-15) é uma **segunda camada**, que reconfere o resultado em caso de falha ou de gravação por outro caminho (importação, reabertura).

## 8. Segurança e privacidade

| Tema | Medida |
|---|---|
| Autenticação | JWT de curta duração (15 min) + refresh token em cookie `HttpOnly`, `Secure`, `SameSite=Strict` |
| Autorização | *Guards* de papel por rota + verificação de escopo (coordenador só altera ofertas dos próprios cursos) |
| Senhas | Argon2id; política mínima de tamanho; bloqueio temporário após tentativas falhas |
| Transporte | HTTPS obrigatório; cabeçalhos de segurança (Helmet); CORS restrito ao domínio da aplicação |
| Entrada de dados | Validação de DTOs; Prisma evita SQL injection; limite de tamanho no upload de importação |
| LGPD | CPF mascarado nas respostas, exceto para Secretaria; motor de IA sem dados pessoais; acesso a dados homologados auditado |
| Auditoria | *Triggers* no PostgreSQL impedem `UPDATE`/`DELETE` em `log_acesso` e `historico_status` |
| Segredos | Variáveis de ambiente (`.env` fora do Git); segredos do CI no GitHub Secrets |

## 9. Atendimento aos requisitos não funcionais

| RNF | Como a arquitetura atende |
|---|---|
| RNF-001 (1,5 s) | Consulta de sobreposição usa índice `(docente_id, semestre_id, dia_semana)`; a IA roda depois da resposta (evento) e o front a busca quando o modal abre |
| RNF-002 (acessibilidade) | Componente `StatusBadge` único com cor + ícone + texto |
| RNF-003 (5 s) | Job de verificação agendado 2 s após cada gravação |
| RNF-004/005 | Módulo Auth & RBAC, seção 8 |
| RNF-006 | Interceptor de mascaramento de CPF; IA sem dados pessoais |
| RNF-007 | Tabelas somente-inclusão com *triggers* |
| RNF-010 | Contêineres sem estado, banco gerenciado com backup diário |
| RNF-011 | API sem estado (escala horizontal); Redis distribui eventos entre instâncias |
| RNF-012 | Módulos isolados, testes no CI, lint e padrões (artefato 05) |
| RNF-013 | WebSocket com salas por usuário |

## 10. Decisões arquiteturais (ADRs)

| ADR | Decisão | Motivo | Consequência |
|---|---|---|---|
| ADR-01 | Monólito modular | Consistência forte e baixa complexidade para equipe pequena | Escala como uma unidade; módulos podem ser extraídos depois |
| ADR-02 | TypeScript de ponta a ponta | Uma linguagem, tipos compartilhados | Tipos e regras de domínio reaproveitados entre front-end e back-end (`packages/shared`) |
| ADR-03 | PostgreSQL relacional | Integridade, bloqueio de linha, *triggers* de auditoria | Esquema precisa de migrações |
| ADR-04 | Bloqueio pessimista por docente + verificação assíncrona | Elimina a condição de corrida no caso comum e garante detecção no restante | Pequena espera entre alocações simultâneas do mesmo docente (raro) |
| ADR-05 | Conflito entre ofertas não homologadas é **registrado**, não impedido | Nenhum coordenador "ganha" por chegar primeiro; homologação bloqueada até resolver | Precisa de tela de conflitos e notificações |
| ADR-06 | Motor de IA determinístico + ranqueamento, sem LLM | Garante sugestões sem novo choque, é explicável, roda localmente e não expõe dados | "Inteligência" depende de boas heurísticas e do histórico de aceite |
| ADR-07 | Horários como intervalos (início/fim), não como "slots" fixos | Instituições têm grades diferentes (50 ou 100 min, sábados) | Detecção por sobreposição de intervalo, em vez de igualdade |
| ADR-08 | WebSocket (Socket.IO) para notificações | Requisito de tempo real (RNF-013) | Servidor mantém conexões; Redis necessário com mais de uma instância |

## 11. Riscos e limitações técnicas

| Risco / limitação | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Formato do arquivo do sistema principal diferente do esperado | Alta | Alto | Mapeamento de colunas configurável; relatório de rejeições; validar cedo com um arquivo real |
| Dados pessoais em ambiente de testes | Média | Alto | Seeds com CPFs fictícios gerados; nunca usar dados reais |
| Condição de corrida não coberta (ex.: importação simultânea) | Baixa | Alto | Verificação assíncrona (PB-15) + teste automatizado com gravações paralelas |
| Excesso de notificações incomodando usuários | Média | Médio | Agrupamento por conflito; preferências de e-mail |
| Hospedagem gratuita com limites (sono, memória) | Média | Médio | Planejar demonstração em ambiente local via Docker Compose |
| Sugestões da IA pouco úteis no início (sem histórico) | Média | Baixo | Heurísticas fixas razoáveis; registrar aceite para calibrar |

Os riscos estão ordenados por impacto e, dentro do mesmo impacto, por probabilidade.

**Limitações aceitas no MVP:** sem escrita no sistema oficial; sem alocação de salas; sem integração de dados com a plataforma de chamados; um semestre ativo por vez.

## 12. Padrões de desenvolvimento (resumo)

Detalhados no artefato 05. Em resumo: Git Flow simplificado (`main`, `develop`, `feature/*`), Conventional Commits, Pull Request com revisão obrigatória e CI verde, ESLint + Prettier, nomes do domínio em português no código (`Oferta`, `Alocacao`) e técnicos em inglês (`controller`, `service`), testes junto a cada regra de negócio.

## 13. Aplicação da Inteligência Artificial neste artefato

A IA (Claude) foi usada para comparar estilos arquiteturais, propor a stack, desenhar os diagramas C4 em Mermaid e listar riscos. Avaliação crítica da equipe:

| Sugestão da IA | Avaliação (escalabilidade · segurança · manutenibilidade · complexidade) | Decisão |
|---|---|---|
| Microsserviços por módulo (Docentes, Alocação, Notificações) | Escala bem, mas complexidade muito alta e transações distribuídas tornariam a validação de conflito inconsistente | **Rejeitada**: monólito modular (ADR-01) |
| Validar conflito só no front-end, para responder rápido | Inseguro (pode ser burlado) e não resolve concorrência | **Rejeitada**: validação no back-end com bloqueio (ADR-04) |
| Usar um LLM (API externa) para sugerir horários | Pode alucinar horários com novo choque; custo por chamada; envio de dados a terceiros (LGPD) | **Rejeitada para o MVP** (ADR-06) |
| Apenas rotina assíncrona para concorrência (como na Fase 1) | Deixa uma janela em que dois choques ficam gravados como válidos | **Ajustada**: bloqueio síncrono + rotina assíncrona como segunda camada |
| Redis + BullMQ para filas | Mais um serviço para operar, mas necessário para *retry* e para escalar a API | **Aceita** |
| Event sourcing para a auditoria | Rastreabilidade total, mas complexidade alta | **Rejeitada**: tabelas somente-inclusão com *triggers* bastam |
