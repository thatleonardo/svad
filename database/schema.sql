-- =====================================================================
-- SVAD — Sistema de Validação e Alocação Docente sem Conflitos
-- Esquema físico (PostgreSQL 16). Fonte da verdade para o artefato
-- 03-Modelo_de_Dados. Na implementação será espelhado em prisma/schema.prisma.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid()

-- ---------- Tipos enumerados ----------
CREATE TYPE papel_usuario      AS ENUM ('COORDENADOR', 'PROFESSOR', 'SECRETARIA', 'GESTAO');
CREATE TYPE status_docente     AS ENUM ('ATIVO', 'INATIVO');
CREATE TYPE status_oferta      AS ENUM ('NAO_INICIADO', 'RASCUNHO', 'EM_CONFLITO', 'HOMOLOGADO');
CREATE TYPE status_conflito    AS ENUM ('ABERTO', 'RESOLVIDO');
CREATE TYPE origem_deteccao    AS ENUM ('SINCRONA', 'ROTINA_ASSINCRONA');
CREATE TYPE status_solicitacao AS ENUM ('PENDENTE', 'APROVADA', 'RECUSADA');
CREATE TYPE tipo_apontamento   AS ENUM ('DOCENTE_NAO_LOCALIZADO', 'MATRICULA_DUPLICADA', 'OUTRO');
CREATE TYPE status_apontamento AS ENUM ('ABERTO', 'RESOLVIDO');
CREATE TYPE acao_secretaria    AS ENUM ('VISUALIZACAO', 'EXPORTACAO');
CREATE TYPE status_importacao  AS ENUM ('PROCESSANDO', 'CONCLUIDA', 'FALHOU');

-- ---------- Acesso ----------
CREATE TABLE usuario (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome         VARCHAR(150) NOT NULL,
  email        VARCHAR(254) NOT NULL UNIQUE,
  senha_hash   VARCHAR(255) NOT NULL,
  papel        papel_usuario NOT NULL,
  ativo        BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Catálogo acadêmico ----------
CREATE TABLE curso (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo  VARCHAR(20)  NOT NULL UNIQUE,
  nome    VARCHAR(150) NOT NULL,
  ativo   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE coordenacao_curso (
  usuario_id UUID NOT NULL REFERENCES usuario(id),
  curso_id   UUID NOT NULL REFERENCES curso(id),
  PRIMARY KEY (usuario_id, curso_id)
);

-- RF-001: o código da disciplina vindo do sistema principal é a chave primária
CREATE TABLE disciplina (
  codigo        VARCHAR(20) PRIMARY KEY,
  nome          VARCHAR(150) NOT NULL,
  carga_horaria SMALLINT NOT NULL CHECK (carga_horaria > 0)
);

CREATE TABLE semestre (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo                 VARCHAR(10) NOT NULL UNIQUE,          -- ex.: 2027.1
  data_inicio            DATE NOT NULL,
  data_fim               DATE NOT NULL,
  prazo_disponibilidade  DATE NOT NULL,                        -- RN-005
  prazo_alocacao         DATE NOT NULL,
  ativo                  BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (data_fim > data_inicio)
);
-- no máximo um semestre ativo
CREATE UNIQUE INDEX ux_semestre_ativo ON semestre (ativo) WHERE ativo;

-- ---------- Docentes ----------
CREATE SEQUENCE docente_seq;

CREATE TABLE docente (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo         VARCHAR(12) NOT NULL UNIQUE
                 DEFAULT ('DOC-' || lpad(nextval('docente_seq')::text, 6, '0')),  -- RN-009
  nome           VARCHAR(150) NOT NULL,
  cpf            CHAR(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'),            -- RN-008
  email          VARCHAR(254) NOT NULL,
  status         status_docente NOT NULL DEFAULT 'ATIVO',
  usuario_id     UUID UNIQUE REFERENCES usuario(id),     -- conta de acesso do professor
  inativado_em   TIMESTAMPTZ,
  inativado_por  UUID REFERENCES usuario(id),
  criado_por     UUID NOT NULL REFERENCES usuario(id),
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status = 'INATIVO') = (inativado_em IS NOT NULL))
);

CREATE TABLE docente_curso (
  docente_id     UUID NOT NULL REFERENCES docente(id),
  curso_id       UUID NOT NULL REFERENCES curso(id),
  vinculado_por  UUID NOT NULL REFERENCES usuario(id),
  vinculado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (docente_id, curso_id)
);

CREATE TABLE disponibilidade (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  docente_id   UUID NOT NULL REFERENCES docente(id),
  semestre_id  UUID NOT NULL REFERENCES semestre(id),
  dia_semana   SMALLINT NOT NULL CHECK (dia_semana BETWEEN 1 AND 7),  -- 1 = segunda
  hora_inicio  TIME NOT NULL,
  hora_fim     TIME NOT NULL,
  CHECK (hora_fim > hora_inicio)
);
CREATE INDEX ix_disp_docente ON disponibilidade (docente_id, semestre_id, dia_semana);

CREATE TABLE solicitacao_alteracao (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  docente_id      UUID NOT NULL REFERENCES docente(id),
  semestre_id     UUID NOT NULL REFERENCES semestre(id),
  justificativa   TEXT NOT NULL,
  alteracao       JSONB NOT NULL,          -- horários a incluir/remover
  status          status_solicitacao NOT NULL DEFAULT 'PENDENTE',
  decidida_por    UUID REFERENCES usuario(id),
  decidida_em     TIMESTAMPTZ,
  motivo_decisao  TEXT,
  criada_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Ofertas e alocações ----------
CREATE TABLE oferta (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  semestre_id        UUID NOT NULL REFERENCES semestre(id),
  curso_id           UUID NOT NULL REFERENCES curso(id),
  disciplina_codigo  VARCHAR(20) NOT NULL REFERENCES disciplina(codigo),
  turma              VARCHAR(10) NOT NULL,
  status             status_oferta NOT NULL DEFAULT 'NAO_INICIADO',   -- RN-001
  homologada_em      TIMESTAMPTZ,
  homologada_por     UUID REFERENCES usuario(id),
  versao             INTEGER NOT NULL DEFAULT 1,                       -- controle otimista do autosave
  atualizado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (semestre_id, curso_id, disciplina_codigo, turma)
);
CREATE INDEX ix_oferta_curso_status ON oferta (semestre_id, curso_id, status);

CREATE TABLE unificacao_turma (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  confirmada_por  UUID NOT NULL REFERENCES usuario(id),               -- RN-003
  confirmada_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  observacao      TEXT
);

-- Uma oferta pode ter várias aulas por semana (uma linha por aula).
-- Campos de docente/dia/horário podem ficar nulos enquanto a oferta está em Rascunho.
CREATE TABLE alocacao (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id             UUID NOT NULL REFERENCES oferta(id) ON DELETE CASCADE,
  semestre_id           UUID NOT NULL REFERENCES semestre(id),   -- desnormalizado p/ índice de conflito
  docente_id            UUID REFERENCES docente(id),
  dia_semana            SMALLINT CHECK (dia_semana BETWEEN 1 AND 7),
  hora_inicio           TIME,
  hora_fim              TIME,
  unificacao_id         UUID REFERENCES unificacao_turma(id),
  fora_disponibilidade  BOOLEAN NOT NULL DEFAULT FALSE,           -- RN-015 (confirmado pelo coordenador)
  criado_por            UUID NOT NULL REFERENCES usuario(id),
  criado_em             TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (hora_inicio IS NULL OR hora_fim IS NULL OR hora_fim > hora_inicio)
);
-- índice usado pela Engine de Conflitos (RNF-001)
CREATE INDEX ix_alocacao_conflito ON alocacao (docente_id, semestre_id, dia_semana)
  WHERE docente_id IS NOT NULL AND dia_semana IS NOT NULL;

CREATE TABLE conflito (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  semestre_id   UUID NOT NULL REFERENCES semestre(id),
  docente_id    UUID NOT NULL REFERENCES docente(id),
  dia_semana    SMALLINT NOT NULL,
  hora_inicio   TIME NOT NULL,
  hora_fim      TIME NOT NULL,
  status        status_conflito NOT NULL DEFAULT 'ABERTO',
  origem        origem_deteccao NOT NULL,                             -- RN-004
  aberto_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvido_em  TIMESTAMPTZ,
  resolvido_por UUID REFERENCES usuario(id)
);
CREATE INDEX ix_conflito_aberto ON conflito (docente_id) WHERE status = 'ABERTO';

CREATE TABLE conflito_alocacao (                                    -- RN-012: N cursos por conflito
  conflito_id  UUID NOT NULL REFERENCES conflito(id) ON DELETE CASCADE,
  alocacao_id  UUID NOT NULL REFERENCES alocacao(id) ON DELETE CASCADE,
  PRIMARY KEY (conflito_id, alocacao_id)
);

CREATE TABLE sugestao_ia (                                          -- RF-019
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conflito_id    UUID NOT NULL REFERENCES conflito(id),
  alocacao_id    UUID NOT NULL REFERENCES alocacao(id) ON DELETE CASCADE,
  candidatos     JSONB NOT NULL,      -- [{dia, inicio, fim, pontuacao, motivo}]
  indice_aceito  SMALLINT,            -- NULL = ignorada; usado p/ recalibrar pesos
  criada_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  respondida_em  TIMESTAMPTZ
);

-- ---------- Secretaria ----------
CREATE TABLE apontamento_cadastral (                                -- RN-013
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id     UUID NOT NULL REFERENCES oferta(id),
  docente_id    UUID NOT NULL REFERENCES docente(id),
  tipo          tipo_apontamento NOT NULL,
  descricao     TEXT NOT NULL,
  status        status_apontamento NOT NULL DEFAULT 'ABERTO',
  criado_por    UUID NOT NULL REFERENCES usuario(id),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvido_em  TIMESTAMPTZ
);

-- ---------- Auditoria (somente inclusão) ----------
CREATE TABLE historico_status (                                     -- RN-001 / RF-018
  id               BIGSERIAL PRIMARY KEY,
  oferta_id        UUID NOT NULL REFERENCES oferta(id),
  status_anterior  status_oferta,
  status_novo      status_oferta NOT NULL,
  motivo           VARCHAR(200) NOT NULL,
  numero_chamado   VARCHAR(30),                                     -- reabertura (RN-006)
  usuario_id       UUID REFERENCES usuario(id),                     -- NULL = sistema
  ocorrido_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_hist_oferta ON historico_status (oferta_id, ocorrido_em);

CREATE TABLE log_acesso_secretaria (                                -- RN-007
  id           BIGSERIAL PRIMARY KEY,
  usuario_id   UUID NOT NULL REFERENCES usuario(id),
  acao         acao_secretaria NOT NULL,
  curso_id     UUID NOT NULL REFERENCES curso(id),
  oferta_id    UUID REFERENCES oferta(id),
  ip           INET,
  ocorrido_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_log_curso ON log_acesso_secretaria (curso_id, ocorrido_em);

CREATE OR REPLACE FUNCTION bloqueia_alteracao() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Tabela % é somente-inclusão (auditoria)', TG_TABLE_NAME;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER tg_hist_imutavel BEFORE UPDATE OR DELETE ON historico_status
  FOR EACH ROW EXECUTE FUNCTION bloqueia_alteracao();
CREATE TRIGGER tg_log_imutavel  BEFORE UPDATE OR DELETE ON log_acesso_secretaria
  FOR EACH ROW EXECUTE FUNCTION bloqueia_alteracao();

-- ---------- Notificações e importação ----------
CREATE TABLE notificacao (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID NOT NULL REFERENCES usuario(id),
  tipo        VARCHAR(40) NOT NULL,     -- CONFLITO, DEVOLUCAO, SOLICITACAO, PENDENCIA...
  titulo      VARCHAR(150) NOT NULL,
  mensagem    TEXT NOT NULL,
  link        VARCHAR(300),
  lida_em     TIMESTAMPTZ,
  criada_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_notif_nao_lidas ON notificacao (usuario_id) WHERE lida_em IS NULL;

CREATE TABLE importacao (                                           -- RF-001
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  arquivo_nome   VARCHAR(255) NOT NULL,
  status         status_importacao NOT NULL DEFAULT 'PROCESSANDO',
  linhas_total   INTEGER NOT NULL DEFAULT 0,
  linhas_ok      INTEGER NOT NULL DEFAULT 0,
  linhas_erro    INTEGER NOT NULL DEFAULT 0,
  erros          JSONB,
  executada_por  UUID NOT NULL REFERENCES usuario(id),
  criada_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Consulta de referência: detecção de conflito ----------
-- Executada dentro da transação, após SELECT ... FROM docente WHERE id = $1 FOR UPDATE.
--
-- SELECT a.*, o.curso_id, o.disciplina_codigo, o.status
--   FROM alocacao a JOIN oferta o ON o.id = a.oferta_id
--  WHERE a.docente_id  = $docente
--    AND a.semestre_id = $semestre
--    AND a.dia_semana  = $dia
--    AND a.hora_inicio < $fim          -- sobreposição de intervalos
--    AND a.hora_fim    > $inicio
--    AND a.id <> $alocacao_atual;
