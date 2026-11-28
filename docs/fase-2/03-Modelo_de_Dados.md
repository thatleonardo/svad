# Modelo de Dados

## 1. Visão geral

O SVAD usa um banco **relacional (PostgreSQL 16)** como fonte única da verdade. A escolha se deve à necessidade de **consistência forte** na validação de conflitos (transações e bloqueio de linha), às **restrições de unicidade** exigidas pelas regras de negócio (CPF, código da disciplina) e à **auditoria imutável** garantida no próprio banco.

| Armazenamento | Conteúdo | Persistência |
|---|---|---|
| **PostgreSQL** | Todos os dados de negócio, auditoria e notificações | Permanente, com backup diário |
| **Redis** | Filas de jobs (BullMQ) e eventos de tempo real | Transitório (pode ser recriado) |
| **Arquivos de importação** | Planilhas enviadas pela Gestão | Processados e descartados; o resultado fica na tabela `importacao` |

Convenções: tabelas e colunas em `snake_case` e no singular; chaves primárias `UUID` (exceto `disciplina`, cuja chave natural vem do sistema principal, e tabelas de log, com `BIGSERIAL`); datas com fuso (`TIMESTAMPTZ`); enumerações como tipos `ENUM` do PostgreSQL.

## 2. Modelo conceitual: núcleo de alocação

```mermaid
erDiagram
  SEMESTRE ||--o{ OFERTA : "possui"
  CURSO ||--o{ OFERTA : "oferece"
  DISCIPLINA ||--o{ OFERTA : "é ofertada em"
  OFERTA ||--o{ ALOCACAO : "tem aulas"
  DOCENTE |o--o{ ALOCACAO : "leciona"
  UNIFICACAO_TURMA |o--o{ ALOCACAO : "une"
  DOCENTE ||--o{ DOCENTE_CURSO : "vinculado a"
  CURSO ||--o{ DOCENTE_CURSO : "tem docentes"
  DOCENTE ||--o{ DISPONIBILIDADE : "declara"
  SEMESTRE ||--o{ DISPONIBILIDADE : "vale para"
  DOCENTE ||--o{ CONFLITO : "envolvido em"
  CONFLITO ||--|{ CONFLITO_ALOCACAO : "agrupa"
  ALOCACAO ||--o{ CONFLITO_ALOCACAO : "participa"
  CONFLITO ||--o{ SUGESTAO_IA : "gera"
  USUARIO ||--o{ COORDENACAO_CURSO : "coordena"
  CURSO ||--o{ COORDENACAO_CURSO : "coordenado por"
  USUARIO |o--o| DOCENTE : "conta do professor"
```

## 3. Modelo conceitual: suporte, auditoria e Secretaria

```mermaid
erDiagram
  OFERTA ||--o{ HISTORICO_STATUS : "registra transições"
  USUARIO |o--o{ HISTORICO_STATUS : "autor"
  USUARIO ||--o{ LOG_ACESSO_SECRETARIA : "acessa"
  CURSO ||--o{ LOG_ACESSO_SECRETARIA : "consultado"
  OFERTA ||--o{ APONTAMENTO_CADASTRAL : "recebe"
  DOCENTE ||--o{ APONTAMENTO_CADASTRAL : "referente a"
  DOCENTE ||--o{ SOLICITACAO_ALTERACAO : "solicita"
  USUARIO ||--o{ NOTIFICACAO : "recebe"
  USUARIO ||--o{ IMPORTACAO : "executa"
```

## 4. Modelo lógico (atributos principais)

```mermaid
erDiagram
  DOCENTE {
    uuid id PK
    varchar codigo UK "DOC-000123"
    varchar nome
    char cpf UK "11 dígitos"
    varchar email
    enum status "ATIVO | INATIVO"
    uuid usuario_id FK
  }
  OFERTA {
    uuid id PK
    uuid semestre_id FK
    uuid curso_id FK
    varchar disciplina_codigo FK
    varchar turma
    enum status "NAO_INICIADO..HOMOLOGADO"
    int versao
  }
  ALOCACAO {
    uuid id PK
    uuid oferta_id FK
    uuid docente_id FK "nulo em rascunho"
    smallint dia_semana "1 a 7"
    time hora_inicio
    time hora_fim
    uuid unificacao_id FK
    bool fora_disponibilidade
  }
  CONFLITO {
    uuid id PK
    uuid docente_id FK
    smallint dia_semana
    time hora_inicio
    time hora_fim
    enum status "ABERTO | RESOLVIDO"
    enum origem "SINCRONA | ROTINA"
  }
  DISCIPLINA {
    varchar codigo PK "do sistema principal"
    varchar nome
    smallint carga_horaria
  }
  DISPONIBILIDADE {
    uuid id PK
    uuid docente_id FK
    uuid semestre_id FK
    smallint dia_semana
    time hora_inicio
    time hora_fim
  }
  DOCENTE ||--o{ ALOCACAO : ""
  OFERTA ||--o{ ALOCACAO : ""
  DISCIPLINA ||--o{ OFERTA : ""
  DOCENTE ||--o{ CONFLITO : ""
  DOCENTE ||--o{ DISPONIBILIDADE : ""
```

## 5. Dicionário de dados

### 5.1 Entidades do núcleo

| Entidade | Descrição | Chave | Restrições importantes | Regras |
|---|---|---|---|---|
| `usuario` | Conta de acesso com um papel | `id` | `email` único; `papel` ∈ {COORDENADOR, PROFESSOR, SECRETARIA, GESTAO} | RNF-004 |
| `curso` | Curso de graduação | `id` | `codigo` único | — |
| `coordenacao_curso` | Quais cursos cada coordenador pode editar | (`usuario_id`, `curso_id`) | — | RNF-004 (escopo) |
| `disciplina` | Disciplina do catálogo | `codigo` | Chave natural vinda do sistema principal | RF-001 |
| `semestre` | Período letivo e prazos | `id` | `codigo` único; apenas um `ativo = true` | RN-005, RF-016 |
| `docente` | Professor (pessoa) | `id` | `cpf` único (11 dígitos); `codigo` gerado `DOC-nnnnnn`; inativação exige data | RN-008, RN-009, RN-010 |
| `docente_curso` | Vínculo do docente a um curso | (`docente_id`, `curso_id`) | — | RF-007 |
| `disponibilidade` | Intervalos em que o docente pode lecionar | `id` | `hora_fim > hora_inicio` | RF-008 |
| `solicitacao_alteracao` | Pedido de mudança fora do prazo | `id` | `alteracao` em JSONB | RN-005, RF-009 |
| `oferta` | Disciplina × curso × turma × semestre | `id` | Única por (`semestre`, `curso`, `disciplina`, `turma`); `versao` para controle de edição concorrente | RN-001 |
| `alocacao` | Uma aula semanal da oferta | `id` | Campos de docente/dia/horário podem ser nulos (Rascunho); `semestre_id` desnormalizado para o índice de conflito | RN-002, RN-011 |
| `unificacao_turma` | Registro da junção de turmas | `id` | Autor e data obrigatórios | RN-003 |
| `conflito` | Choque detectado para um docente | `id` | `origem` indica se veio da validação síncrona ou da rotina | RN-002, RN-004 |
| `conflito_alocacao` | Alocações envolvidas no conflito (N cursos) | (`conflito_id`, `alocacao_id`) | — | RN-012 |
| `sugestao_ia` | Candidatos sugeridos e qual foi aceito | `id` | `candidatos` em JSONB | RF-019 |

### 5.2 Entidades de suporte e auditoria

| Entidade | Descrição | Chave | Restrições importantes | Regras |
|---|---|---|---|---|
| `historico_status` | Toda transição de status da oferta | `id` (BIGSERIAL) | **Somente inclusão** (trigger); `numero_chamado` em reaberturas | RN-001, RN-006, RF-018 |
| `log_acesso_secretaria` | Visualizações e exportações da Secretaria | `id` (BIGSERIAL) | **Somente inclusão** (trigger) | RN-007, RF-012, RF-017 |
| `apontamento_cadastral` | Divergência apontada pela Secretaria | `id` | `tipo` ∈ {DOCENTE_NAO_LOCALIZADO, MATRICULA_DUPLICADA, OUTRO} | RN-013 |
| `notificacao` | Mensagem para um usuário | `id` | Índice parcial nas não lidas (contador de pendências) | RF-025 |
| `importacao` | Execução de carga inicial | `id` | Contadores e erros por linha | RF-001 |

### 5.3 Exemplo de atributos: `alocacao`

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| `id` | UUID | não | Identificador |
| `oferta_id` | UUID (FK `oferta`) | não | Oferta a que a aula pertence |
| `semestre_id` | UUID (FK `semestre`) | não | Cópia do semestre da oferta, para indexação |
| `docente_id` | UUID (FK `docente`) | sim | Docente; nulo enquanto Rascunho |
| `dia_semana` | SMALLINT 1–7 | sim | 1 = segunda-feira |
| `hora_inicio` / `hora_fim` | TIME | sim | Intervalo da aula; `hora_fim > hora_inicio` |
| `unificacao_id` | UUID (FK) | sim | Preenchido quando a aula é unificada com outra turma |
| `fora_disponibilidade` | BOOLEAN | não | Coordenador confirmou alocação fora da disponibilidade (RN-015) |
| `criado_por`, `criado_em`, `atualizado_em` | UUID / TIMESTAMPTZ | não | Rastreabilidade |

### 5.4 Status da oferta (`status_oferta`)

| Valor | Exibição | Quando ocorre |
|---|---|---|
| `NAO_INICIADO` | <span class="st cinza">Não Iniciado</span> | Oferta importada sem nenhuma alocação preenchida |
| `RASCUNHO` | <span class="st amarelo">Rascunho</span> | Alguma alocação parcial ou completa, sem conflito; ou devolvida pela Secretaria |
| `EM_CONFLITO` | <span class="st laranja">Em Conflito</span> | Alguma alocação participa de conflito `ABERTO` |
| `HOMOLOGADO` | <span class="st verde">Homologado</span> | Homologada pelo coordenador; travada |

## 6. Como o banco garante as regras de negócio

| Regra | Mecanismo no banco |
|---|---|
| RN-008 (CPF único) | `UNIQUE (cpf)` + `CHECK` de formato; dígitos verificadores validados na API |
| RN-009 (ID automático) | `DEFAULT 'DOC-' || lpad(nextval('docente_seq'), 6, '0')` |
| RF-001 (código da disciplina) | `disciplina.codigo` é a chave primária; importação faz `INSERT … ON CONFLICT (codigo) DO UPDATE` |
| Oferta única | `UNIQUE (semestre_id, curso_id, disciplina_codigo, turma)` |
| RN-002 / RN-004 (conflito e concorrência) | Transação com `SELECT … FROM docente WHERE id = $1 FOR UPDATE` antes da consulta de sobreposição (índice `ix_alocacao_conflito`) |
| RN-007 / RNF-007 (auditoria imutável) | *Triggers* `BEFORE UPDATE OR DELETE` que lançam exceção em `historico_status` e `log_acesso_secretaria` |
| Um semestre ativo | Índice único parcial `WHERE ativo` |
| RN-010 (inativação consistente) | `CHECK ((status = 'INATIVO') = (inativado_em IS NOT NULL))` |

**Consulta de detecção de sobreposição** (dois intervalos se sobrepõem quando um começa antes de o outro terminar):

```sql
SELECT a.id, o.curso_id, o.disciplina_codigo, o.status
  FROM alocacao a
  JOIN oferta o ON o.id = a.oferta_id
 WHERE a.docente_id  = :docente
   AND a.semestre_id = :semestre
   AND a.dia_semana  = :dia
   AND a.hora_inicio < :fim
   AND a.hora_fim    > :inicio
   AND a.id <> :alocacao_atual;
```

## 7. Volume, retenção e backup

| Item | Estimativa / política |
|---|---|
| Volume por semestre | ~5.000 ofertas, ~8.000 alocações, ~1.000 docentes (RNF-011) |
| Crescimento de logs | ~50 mil linhas/semestre em `log_acesso_secretaria` e `historico_status` |
| Retenção de auditoria | Mínimo de 5 anos (RNF-007) |
| Backup | Diário completo + retenção de 30 dias; teste de restauração por semestre |
| Dados pessoais | CPF e e-mail só em `docente`/`usuario`; mascarados nas respostas da API (RNF-006) |
| Ambientes de teste | Seeds com CPFs fictícios válidos, gerados por script |

## 8. Script físico (DDL)

Arquivo do projeto: `database/schema.sql`. Na implementação, o mesmo esquema será mantido via migrações do Prisma.

```sql
<!-- include: ../../database/schema.sql -->
```

## 9. Aplicação da Inteligência Artificial neste artefato

A IA (Claude) gerou a primeira versão das entidades a partir dos RFs, o DER em Mermaid e o DDL. Avaliação crítica da equipe:

| Sugestão da IA | Avaliação | Decisão |
|---|---|---|
| Modelar horários como "slots" fixos (ex.: `slot_id` 1–6 por turno) | Mais simples, mas prende o sistema a uma grade específica e não representa aulas de duração diferente (manutenibilidade) | **Rejeitada**: intervalos `hora_inicio`/`hora_fim` (ADR-07) |
| Guardar o status só na oferta, sem histórico | Não atende RF-018 nem a auditoria | **Ajustada**: tabela `historico_status` somente-inclusão |
| Usar o CPF como chave primária do docente | Expõe dado pessoal em todas as FKs e nos logs (segurança/LGPD) | **Rejeitada**: UUID interno + CPF `UNIQUE` |
| Constraint de exclusão (`EXCLUDE USING gist`) para impedir sobreposição no banco | Impediria também os casos permitidos (unificação RN-003 e conflitos registrados de RN-002) | **Rejeitada**: validação na transação com bloqueio por docente |
| Desnormalizar `semestre_id` em `alocacao` | Pequena redundância, mas permite o índice que garante o RNF-001 | **Aceita** |
