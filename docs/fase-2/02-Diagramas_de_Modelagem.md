# Diagramas de Modelagem

## 1. Introdução

Este artefato reúne os diagramas que modelam o SVAD sob diferentes pontos de vista:

| Diagrama | Pergunta que responde |
|---|---|
| Casos de uso | **O que** cada ator faz no sistema? |
| Máquina de estados | **Como** a oferta muda de status? |
| Classes de domínio | **Quais** objetos existem e como se relacionam? |
| Componentes | **Como** o software está dividido? |
| Sequência | **Em que ordem** os componentes conversam nos fluxos críticos? |
| Atividades | **Qual** é o fluxo de trabalho do semestre? |
| Implantação | **Onde** cada parte roda? |

Todos os diagramas foram escritos como código (Mermaid). Os nomes de entidades e módulos são os mesmos do Documento de Arquitetura (01) e do Modelo de Dados (03).

## 2. Diagramas de casos de uso

### 2.1 Coordenador de Curso

```mermaid
flowchart LR
  C([👤 Coordenador<br/>de Curso])
  subgraph SVAD
    UC01([UC01 Cadastrar docente por CPF])
    UC02([UC02 Vincular docente existente])
    UC03([UC03 Alocar docente na oferta])
    UC04([UC04 Validar conflito])
    UC05([UC05 Confirmar unificação de turmas])
    UC06([UC06 Resolver conflito])
    UC07([UC07 Aplicar sugestão da IA])
    UC08([UC08 Homologar oferta])
    UC09([UC09 Ver central de pendências])
    UC10([UC10 Decidir solicitação fora do prazo])
  end
  C --- UC01
  C --- UC02
  C --- UC03
  C --- UC06
  C --- UC08
  C --- UC09
  C --- UC10
  UC03 -. include .-> UC04
  UC05 -. extend .-> UC04
  UC06 -. include .-> UC07
  UC01 -. extend .-> UC02
```

### 2.2 Professor, Secretaria e Gestão

```mermaid
flowchart LR
  P([👤 Professor])
  S([👤 Secretaria<br/>Acadêmica])
  G([👤 Gestão<br/>Acadêmica])
  subgraph SVAD
    UC11([UC11 Declarar disponibilidade])
    UC12([UC12 Solicitar alteração fora do prazo])
    UC13([UC13 Consultar agenda])
    UC14([UC14 Consultar homologadas por curso])
    UC15([UC15 Exportar ofertas])
    UC16([UC16 Registrar acesso no log])
    UC17([UC17 Apontar divergência cadastral])
    UC18([UC18 Inativar docente])
    UC19([UC19 Definir semestre e prazos])
    UC20([UC20 Acompanhar dashboard])
    UC21([UC21 Auditar histórico e acessos])
    UC22([UC22 Importar carga inicial])
    UC23([UC23 Reabrir oferta homologada])
  end
  P --- UC11
  P --- UC12
  P --- UC13
  S --- UC14
  S --- UC15
  S --- UC17
  S --- UC18
  UC14 -. include .-> UC16
  UC15 -. include .-> UC16
  G --- UC19
  G --- UC20
  G --- UC21
  G --- UC22
  G --- UC23
```

### 2.3 Descrição dos principais casos de uso

| Caso de uso | Ator | Pré-condição | Fluxo principal | Fluxos alternativos | Requisitos |
|---|---|---|---|---|---|
| **UC03 Alocar docente** | Coordenador | Oferta do próprio curso, não homologada; semestre dentro do prazo | 1. Seleciona a oferta. 2. Escolhe docente vinculado, dia e horário. 3. Sistema valida (UC04). 4. Sistema grava e atualiza o status | 3a. Choque no mesmo curso/disciplina → UC05. 3b. Choque com homologada → recusa e orienta chamado. 3c. Choque com não homologada → grava e abre conflito. 3d. Fora da disponibilidade → pede confirmação | RF-003, RN-002, RN-003, RN-015 |
| **UC06 Resolver conflito** | Coordenador | Conflito aberto envolvendo o curso | 1. Abre o conflito pela central. 2. Vê cursos e horários envolvidos e as sugestões da IA. 3. Aplica uma sugestão (UC07) ou muda manualmente. 4. Sistema reavalia e fecha o conflito | 3a. Outro coordenador resolve antes → notificação de conflito resolvido | RF-020, RF-019, RN-012 |
| **UC08 Homologar oferta** | Coordenador | Oferta completa, sem conflito, docente ativo | 1. Clica em "Homologar". 2. Sistema confere RN-014. 3. Status → Homologado; registra histórico | 2a. Pré-condição falha → mostra o motivo e não homologa | RF-006, RN-014 |
| **UC17 Apontar divergência** | Secretaria | Oferta homologada | 1. Seleciona a oferta. 2. Escolhe o tipo e descreve. 3. Sistema volta a oferta para Rascunho e notifica coordenador e Gestão | — | RF-013, RN-013 |
| **UC11 Declarar disponibilidade** | Professor | Semestre ativo | 1. Marca intervalos na matriz. 2. Sistema salva | 1a. Prazo encerrado → UC12 | RF-008, RN-005 |

## 3. Máquina de estados da oferta (RN-001)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> NaoIniciado: importada (RF-001)
  NaoIniciado --> Rascunho: primeira alocação\n(autosave)
  Rascunho --> Rascunho: edição / autosave
  Rascunho --> EmConflito: choque com outro curso\n(síncrono ou rotina)
  EmConflito --> Rascunho: conflito resolvido
  Rascunho --> Homologado: homologar\n[completa, sem conflito,\ndocente ativo]
  Homologado --> Rascunho: divergência da Secretaria (RN-013)\nou reabertura com chamado (RN-006)
  Rascunho --> NaoIniciado: todas as alocações removidas

  NaoIniciado: Não Iniciado (cinza)
  Rascunho: Rascunho (amarelo)
  EmConflito: Em Conflito (laranja)
  Homologado: Homologado (verde)
```

Toda transição grava uma linha em `historico_status` (de, para, motivo, autor, data).

## 4. Diagrama de classes de domínio

```mermaid
classDiagram
  direction LR
  class Usuario {
    +UUID id
    +String nome
    +String email
    +Papel papel
    +boolean ativo
  }
  class Docente {
    +UUID id
    +String codigo
    +String nome
    +Cpf cpf
    +String email
    +StatusDocente status
    +inativar(por: Usuario)
    +estaDisponivel(h: Horario) boolean
  }
  class Curso {
    +UUID id
    +String codigo
    +String nome
  }
  class Disciplina {
    +String codigo
    +String nome
    +int cargaHoraria
  }
  class Semestre {
    +UUID id
    +String codigo
    +Date prazoDisponibilidade
    +Date prazoAlocacao
    +dentroDoPrazoDeAlocacao() boolean
  }
  class Oferta {
    +UUID id
    +String turma
    +StatusOferta status
    +int versao
    +recalcularStatus()
    +podeHomologar() boolean
    +homologar(por: Usuario)
    +devolverParaRascunho(motivo)
  }
  class Alocacao {
    +UUID id
    +Horario horario
    +boolean foraDisponibilidade
    +estaCompleta() boolean
    +sobrepoe(outra: Alocacao) boolean
  }
  class Horario {
    <<value object>>
    +int diaSemana
    +Time inicio
    +Time fim
    +sobrepoe(outro: Horario) boolean
  }
  class Conflito {
    +UUID id
    +StatusConflito status
    +OrigemDeteccao origem
    +resolver(por: Usuario)
  }
  class UnificacaoTurma {
    +UUID id
    +Usuario confirmadaPor
  }
  class Disponibilidade {
    +Horario horario
  }
  class SugestaoIA {
    +List~Candidato~ candidatos
    +int indiceAceito
  }
  class ApontamentoCadastral {
    +TipoApontamento tipo
    +String descricao
  }
  class HistoricoStatus {
    +StatusOferta anterior
    +StatusOferta novo
    +String motivo
  }
  class StatusOferta {
    <<enumeration>>
    NAO_INICIADO
    RASCUNHO
    EM_CONFLITO
    HOMOLOGADO
  }

  Semestre "1" o-- "*" Oferta
  Curso "1" o-- "*" Oferta
  Disciplina "1" o-- "*" Oferta
  Oferta "1" *-- "1..*" Alocacao
  Alocacao "*" --> "0..1" Docente
  Alocacao *-- Horario
  Alocacao "*" --> "0..1" UnificacaoTurma
  Conflito "1" --> "2..*" Alocacao : envolve
  Conflito "1" --> "*" SugestaoIA
  Docente "1" *-- "*" Disponibilidade
  Disponibilidade *-- Horario
  Docente "*" -- "*" Curso : vínculo
  Usuario "1" -- "0..1" Docente : conta
  Usuario "*" -- "*" Curso : coordena
  Oferta "1" *-- "*" HistoricoStatus
  Oferta "1" --> "*" ApontamentoCadastral
  Oferta --> StatusOferta
```

## 5. Diagrama de componentes (back-end)

```mermaid
flowchart TB
  subgraph API [API NestJS]
    direction TB
    subgraph borda [Borda]
      REST[Controllers REST]
      WS[Gateway WebSocket]
      GUARD[Guards JWT + RBAC]
    end
    subgraph dominio [Módulos de domínio]
      ALOC[AlocacaoService]
      CONF[ConflitoEngine]
      IA[SugestaoIAService]
      DOC[DocenteService]
      OFE[OfertaService<br/>máquina de estados]
      SEC[SecretariaService]
      AUD[AuditoriaService]
      NOT[NotificacaoService]
      IMP[ImportacaoService]
    end
    BUS{{EventBus interno}}
    PRISMA[(PrismaClient)]
  end
  WORKER[Worker BullMQ<br/>VerificacaoConcorrenciaJob<br/>ImportacaoJob · EmailJob]

  REST --> GUARD --> ALOC & DOC & SEC & IMP & OFE
  ALOC --> CONF
  ALOC --> OFE
  CONF --> PRISMA
  ALOC -- AlocacaoGravada --> BUS
  CONF -- ConflitoDetectado --> BUS
  OFE -- StatusAlterado --> BUS
  BUS --> NOT
  BUS --> AUD
  BUS --> IA
  BUS -- enfileira --> WORKER
  NOT --> WS
  SEC --> AUD
  DOC & OFE & SEC & AUD & NOT & IMP & IA --> PRISMA
  WORKER --> CONF
```

**Interfaces entre componentes:**

| Provedor | Interface (resumo) | Consumidores |
|---|---|---|
| `ConflitoEngine` | `verificar(alocacao): ResultadoConflito` · `reverificarDocente(docenteId, semestreId)` | AlocacaoService, Worker |
| `OfertaService` | `recalcularStatus(ofertaId)` · `homologar(ofertaId, usuario)` · `devolver(ofertaId, motivo)` | AlocacaoService, SecretariaService |
| `SugestaoIAService` | `sugerir(conflitoId, alocacaoId): Candidato[]` | Controller de conflitos, EventBus |
| `NotificacaoService` | `notificar(usuarios[], evento)` · `contarPendencias(usuario)` | EventBus |
| `AuditoriaService` | `registrarAcesso(usuario, acao, curso)` · `registrarTransicao(...)` | SecretariaService, EventBus |

## 6. Diagramas de sequência

### 6.1 Alocar docente com choque entre cursos (RN-002, RN-012)

```mermaid
sequenceDiagram
  autonumber
  actor C as Coordenador (Curso A)
  participant W as Web (SPA)
  participant API as AlocacaoController
  participant AS as AlocacaoService
  participant CE as ConflitoEngine
  participant DB as PostgreSQL
  participant BUS as EventBus
  participant N as NotificacaoService
  actor C2 as Coordenador (Curso B)

  C->>W: escolhe docente, terça 19:00–20:40
  W->>API: POST /ofertas/{id}/alocacoes
  API->>AS: alocar(dto, usuario)
  AS->>DB: BEGIN + SELECT docente FOR UPDATE
  AS->>CE: verificar(alocacao)
  CE->>DB: busca alocações sobrepostas do docente
  DB-->>CE: alocação no Curso B (Rascunho)
  CE-->>AS: CONFLITO_ENTRE_CURSOS (não homologado)
  AS->>DB: INSERT alocacao, conflito, conflito_alocacao
  AS->>DB: UPDATE ofertas A e B → EM_CONFLITO + historico_status
  AS->>DB: COMMIT
  AS->>BUS: ConflitoDetectado
  AS-->>API: 201 {status: EM_CONFLITO, conflitoId}
  API-->>W: resposta em até 1,5 s
  W-->>C: oferta laranja + painel do conflito
  BUS->>N: notificar coordenadores A e B e o docente
  N-->>C2: WebSocket "conflito.aberto"
  W->>API: GET /conflitos/{id}/sugestoes
  API-->>W: 2–3 sugestões da IA
```

### 6.2 Choque no mesmo curso e disciplina: unificação (RN-003)

```mermaid
sequenceDiagram
  autonumber
  actor C as Coordenador
  participant W as Web
  participant API as API
  participant CE as ConflitoEngine
  C->>W: aloca Prof. A na Turma B, mesmo horário da Turma A
  W->>API: POST /ofertas/{turmaB}/alocacoes
  API->>CE: verificar
  CE-->>API: mesmo curso e disciplina
  API-->>W: 409 UNIFICACAO_NECESSARIA
  W-->>C: modal "As turmas estarão juntas nessa aula?"
  alt Sim
    C->>W: confirma
    W->>API: POST /alocacoes/unificacao {turmas, horário}
    API-->>W: 201 unificação registrada (autor, data)
  else Não
    C->>W: cancela
    W-->>C: alocação descartada
  end
```

### 6.3 Devolução por divergência cadastral (RN-013)

```mermaid
sequenceDiagram
  autonumber
  actor S as Secretaria
  participant W as Web
  participant SS as SecretariaService
  participant AUD as AuditoriaService
  participant OS as OfertaService
  participant N as NotificacaoService
  S->>W: abre curso no painel
  W->>SS: GET /secretaria/cursos/{id}/homologadas
  SS->>AUD: registrarAcesso(VISUALIZACAO)
  SS-->>W: ofertas homologadas
  S->>W: "Registrar Apontamento Cadastral"
  W->>SS: POST /ofertas/{id}/apontamentos
  SS->>OS: devolver(oferta, "divergência cadastral")
  OS->>OS: HOMOLOGADO → RASCUNHO + histórico
  SS->>N: notificar coordenador e Gestão
  SS-->>W: 201 apontamento registrado
```

### 6.4 Verificação assíncrona de concorrência (RN-004)

```mermaid
sequenceDiagram
  autonumber
  participant AS as AlocacaoService
  participant Q as Fila (Redis/BullMQ)
  participant WK as Worker
  participant CE as ConflitoEngine
  participant N as NotificacaoService
  AS->>Q: agenda verificar(docente, semestre) em 2 s
  Q->>WK: entrega job
  WK->>CE: reverificarDocente()
  CE->>CE: compara todas as alocações do docente
  alt choque não registrado encontrado
    CE->>CE: abre conflito (origem = ROTINA_ASSINCRONA)
    CE->>N: notifica coordenadores e docente
  else nenhum choque novo
    CE-->>WK: ok
  end
```

## 7. Diagrama de atividades: ciclo do semestre

```mermaid
flowchart TD
  A([Início]) --> B[Gestão cria semestre e prazos]
  B --> C[Gestão importa ofertas do sistema principal]
  C --> D[Professores declaram disponibilidade]
  D --> E[Coordenadores alocam docentes]
  E --> F{Conflito?}
  F -- sim --> G[Coordenadores negociam<br/>com sugestões da IA]
  G --> E
  F -- não --> H[Coordenador homologa ofertas]
  H --> I[Secretaria consulta/exporta<br/>e registra no sistema oficial]
  I --> J{Divergência?}
  J -- sim --> K[Oferta volta a Rascunho]
  K --> E
  J -- não --> L[Gestão acompanha dashboard<br/>até 100% homologado]
  L --> M([Fim do ciclo])
```

## 8. Diagrama de implantação

```mermaid
flowchart LR
  subgraph cliente [Dispositivo do usuário]
    BR[Navegador<br/>Chrome / Edge / Firefox]
  end
  subgraph nuvem [Provedor de nuvem: Render/Railway]
    CDN[Hospedagem estática<br/>build do React]
    subgraph ct [Contêineres Docker]
      API1[api: NestJS<br/>N instâncias]
      WK1[worker: NestJS + BullMQ]
    end
    PG[(PostgreSQL gerenciado<br/>backup diário)]
    RD[(Redis gerenciado)]
  end
  SMTP[SMTP institucional]
  BR -- HTTPS --> CDN
  BR -- HTTPS / WSS --> API1
  API1 --> PG
  API1 <--> RD
  WK1 <--> RD
  WK1 --> PG
  WK1 --> SMTP
```

Em desenvolvimento, todos os serviços sobem localmente com `docker compose up` (ver artefato 05).

## 9. Aplicação da Inteligência Artificial neste artefato

A IA (Claude) gerou os diagramas em Mermaid a partir dos requisitos e do Documento de Arquitetura. Como a saída é código, cada diagrama foi revisado e corrigido no próprio texto. Avaliação crítica:

| Sugestão da IA | Avaliação | Decisão |
|---|---|---|
| Transição direta Homologado → Em Conflito | Contradiz RN-006: oferta homologada não entra em conflito, a nova alocação é recusada | **Corrigida**: só Homologado → Rascunho, por divergência ou reabertura |
| Um único diagrama de casos de uso com todos os atores | Ilegível com 23 casos de uso | **Ajustada**: separado por ator |
| Classe `Grade` agregando todas as ofertas de um curso | Não existe no modelo de dados e não tem comportamento próprio (complexidade sem ganho) | **Rejeitada**: a grade é uma consulta de `Oferta` por curso e semestre |
| `Horario` como objeto de valor com `sobrepoe()` | Centraliza a regra de sobreposição, reaproveitada em disponibilidade, alocação e IA (manutenibilidade) | **Aceita** |
