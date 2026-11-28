-- RN-009: sequência do código do docente (DOC-000123)
CREATE SEQUENCE IF NOT EXISTS "docente_seq";

-- CreateEnum
CREATE TYPE "papel_usuario" AS ENUM ('COORDENADOR', 'PROFESSOR', 'SECRETARIA', 'GESTAO');

-- CreateEnum
CREATE TYPE "status_docente" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "status_oferta" AS ENUM ('NAO_INICIADO', 'RASCUNHO', 'EM_CONFLITO', 'HOMOLOGADO');

-- CreateEnum
CREATE TYPE "status_conflito" AS ENUM ('ABERTO', 'RESOLVIDO');

-- CreateEnum
CREATE TYPE "origem_deteccao" AS ENUM ('SINCRONA', 'ROTINA_ASSINCRONA');

-- CreateEnum
CREATE TYPE "status_solicitacao" AS ENUM ('PENDENTE', 'APROVADA', 'RECUSADA');

-- CreateEnum
CREATE TYPE "tipo_apontamento" AS ENUM ('DOCENTE_NAO_LOCALIZADO', 'MATRICULA_DUPLICADA', 'OUTRO');

-- CreateEnum
CREATE TYPE "status_apontamento" AS ENUM ('ABERTO', 'RESOLVIDO');

-- CreateEnum
CREATE TYPE "acao_secretaria" AS ENUM ('VISUALIZACAO', 'EXPORTACAO');

-- CreateEnum
CREATE TYPE "status_importacao" AS ENUM ('PROCESSANDO', 'CONCLUIDA', 'FALHOU');

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "senha_hash" VARCHAR(255) NOT NULL,
    "papel" "papel_usuario" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "curso" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "curso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coordenacao_curso" (
    "usuario_id" UUID NOT NULL,
    "curso_id" UUID NOT NULL,

    CONSTRAINT "coordenacao_curso_pkey" PRIMARY KEY ("usuario_id","curso_id")
);

-- CreateTable
CREATE TABLE "disciplina" (
    "codigo" VARCHAR(20) NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "carga_horaria" SMALLINT NOT NULL,

    CONSTRAINT "disciplina_pkey" PRIMARY KEY ("codigo")
);

-- CreateTable
CREATE TABLE "semestre" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(10) NOT NULL,
    "data_inicio" DATE NOT NULL,
    "data_fim" DATE NOT NULL,
    "prazo_disponibilidade" DATE NOT NULL,
    "prazo_alocacao" DATE NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "semestre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "docente" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(12) NOT NULL DEFAULT ('DOC-'::text || lpad((nextval('docente_seq'::regclass))::text, 6, '0'::text)),
    "nome" VARCHAR(150) NOT NULL,
    "cpf" CHAR(11) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "status" "status_docente" NOT NULL DEFAULT 'ATIVO',
    "usuario_id" UUID,
    "inativado_em" TIMESTAMPTZ,
    "inativado_por" UUID,
    "criado_por" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "docente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "docente_curso" (
    "docente_id" UUID NOT NULL,
    "curso_id" UUID NOT NULL,
    "vinculado_por" UUID NOT NULL,
    "vinculado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "docente_curso_pkey" PRIMARY KEY ("docente_id","curso_id")
);

-- CreateTable
CREATE TABLE "disponibilidade" (
    "id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "semestre_id" UUID NOT NULL,
    "dia_semana" SMALLINT NOT NULL,
    "hora_inicio" TIME(0) NOT NULL,
    "hora_fim" TIME(0) NOT NULL,

    CONSTRAINT "disponibilidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitacao_alteracao" (
    "id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "semestre_id" UUID NOT NULL,
    "justificativa" TEXT NOT NULL,
    "alteracao" JSONB NOT NULL,
    "status" "status_solicitacao" NOT NULL DEFAULT 'PENDENTE',
    "decidida_por" UUID,
    "decidida_em" TIMESTAMPTZ,
    "motivo_decisao" TEXT,
    "criada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solicitacao_alteracao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oferta" (
    "id" UUID NOT NULL,
    "semestre_id" UUID NOT NULL,
    "curso_id" UUID NOT NULL,
    "disciplina_codigo" VARCHAR(20) NOT NULL,
    "turma" VARCHAR(10) NOT NULL,
    "status" "status_oferta" NOT NULL DEFAULT 'NAO_INICIADO',
    "homologada_em" TIMESTAMPTZ,
    "homologada_por" UUID,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "atualizado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oferta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "unificacao_turma" (
    "id" UUID NOT NULL,
    "confirmada_por" UUID NOT NULL,
    "confirmada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacao" TEXT,

    CONSTRAINT "unificacao_turma_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alocacao" (
    "id" UUID NOT NULL,
    "oferta_id" UUID NOT NULL,
    "semestre_id" UUID NOT NULL,
    "docente_id" UUID,
    "dia_semana" SMALLINT,
    "hora_inicio" TIME(0),
    "hora_fim" TIME(0),
    "unificacao_id" UUID,
    "fora_disponibilidade" BOOLEAN NOT NULL DEFAULT false,
    "criado_por" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alocacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conflito" (
    "id" UUID NOT NULL,
    "semestre_id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "dia_semana" SMALLINT NOT NULL,
    "hora_inicio" TIME(0) NOT NULL,
    "hora_fim" TIME(0) NOT NULL,
    "status" "status_conflito" NOT NULL DEFAULT 'ABERTO',
    "origem" "origem_deteccao" NOT NULL,
    "aberto_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvido_em" TIMESTAMPTZ,
    "resolvido_por" UUID,

    CONSTRAINT "conflito_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conflito_alocacao" (
    "conflito_id" UUID NOT NULL,
    "alocacao_id" UUID NOT NULL,

    CONSTRAINT "conflito_alocacao_pkey" PRIMARY KEY ("conflito_id","alocacao_id")
);

-- CreateTable
CREATE TABLE "sugestao_ia" (
    "id" UUID NOT NULL,
    "conflito_id" UUID NOT NULL,
    "alocacao_id" UUID NOT NULL,
    "candidatos" JSONB NOT NULL,
    "indice_aceito" SMALLINT,
    "criada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondida_em" TIMESTAMPTZ,

    CONSTRAINT "sugestao_ia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apontamento_cadastral" (
    "id" UUID NOT NULL,
    "oferta_id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "tipo" "tipo_apontamento" NOT NULL,
    "descricao" TEXT NOT NULL,
    "status" "status_apontamento" NOT NULL DEFAULT 'ABERTO',
    "criado_por" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvido_em" TIMESTAMPTZ,

    CONSTRAINT "apontamento_cadastral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_status" (
    "id" BIGSERIAL NOT NULL,
    "oferta_id" UUID NOT NULL,
    "status_anterior" "status_oferta",
    "status_novo" "status_oferta" NOT NULL,
    "motivo" VARCHAR(200) NOT NULL,
    "numero_chamado" VARCHAR(30),
    "usuario_id" UUID,
    "ocorrido_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_acesso_secretaria" (
    "id" BIGSERIAL NOT NULL,
    "usuario_id" UUID NOT NULL,
    "acao" "acao_secretaria" NOT NULL,
    "curso_id" UUID NOT NULL,
    "oferta_id" UUID,
    "ip" INET,
    "ocorrido_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_acesso_secretaria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificacao" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "tipo" VARCHAR(40) NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "mensagem" TEXT NOT NULL,
    "link" VARCHAR(300),
    "lida_em" TIMESTAMPTZ,
    "criada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "importacao" (
    "id" UUID NOT NULL,
    "arquivo_nome" VARCHAR(255) NOT NULL,
    "status" "status_importacao" NOT NULL DEFAULT 'PROCESSANDO',
    "linhas_total" INTEGER NOT NULL DEFAULT 0,
    "linhas_ok" INTEGER NOT NULL DEFAULT 0,
    "linhas_erro" INTEGER NOT NULL DEFAULT 0,
    "erros" JSONB,
    "executada_por" UUID NOT NULL,
    "criada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "importacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "curso_codigo_key" ON "curso"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "semestre_codigo_key" ON "semestre"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "docente_codigo_key" ON "docente"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "docente_cpf_key" ON "docente"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "docente_usuario_id_key" ON "docente"("usuario_id");

-- CreateIndex
CREATE INDEX "ix_disp_docente" ON "disponibilidade"("docente_id", "semestre_id", "dia_semana");

-- CreateIndex
CREATE INDEX "ix_oferta_curso_status" ON "oferta"("semestre_id", "curso_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "oferta_semestre_id_curso_id_disciplina_codigo_turma_key" ON "oferta"("semestre_id", "curso_id", "disciplina_codigo", "turma");

-- CreateIndex
CREATE INDEX "ix_hist_oferta" ON "historico_status"("oferta_id", "ocorrido_em");

-- CreateIndex
CREATE INDEX "ix_log_curso" ON "log_acesso_secretaria"("curso_id", "ocorrido_em");

-- AddForeignKey
ALTER TABLE "coordenacao_curso" ADD CONSTRAINT "coordenacao_curso_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coordenacao_curso" ADD CONSTRAINT "coordenacao_curso_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "docente" ADD CONSTRAINT "docente_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "docente_curso" ADD CONSTRAINT "docente_curso_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "docente_curso" ADD CONSTRAINT "docente_curso_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disponibilidade" ADD CONSTRAINT "disponibilidade_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disponibilidade" ADD CONSTRAINT "disponibilidade_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "semestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacao_alteracao" ADD CONSTRAINT "solicitacao_alteracao_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacao_alteracao" ADD CONSTRAINT "solicitacao_alteracao_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "semestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "semestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_disciplina_codigo_fkey" FOREIGN KEY ("disciplina_codigo") REFERENCES "disciplina"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "semestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_unificacao_id_fkey" FOREIGN KEY ("unificacao_id") REFERENCES "unificacao_turma"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conflito" ADD CONSTRAINT "conflito_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "semestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conflito" ADD CONSTRAINT "conflito_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conflito_alocacao" ADD CONSTRAINT "conflito_alocacao_conflito_id_fkey" FOREIGN KEY ("conflito_id") REFERENCES "conflito"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conflito_alocacao" ADD CONSTRAINT "conflito_alocacao_alocacao_id_fkey" FOREIGN KEY ("alocacao_id") REFERENCES "alocacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sugestao_ia" ADD CONSTRAINT "sugestao_ia_conflito_id_fkey" FOREIGN KEY ("conflito_id") REFERENCES "conflito"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sugestao_ia" ADD CONSTRAINT "sugestao_ia_alocacao_id_fkey" FOREIGN KEY ("alocacao_id") REFERENCES "alocacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apontamento_cadastral" ADD CONSTRAINT "apontamento_cadastral_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apontamento_cadastral" ADD CONSTRAINT "apontamento_cadastral_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status" ADD CONSTRAINT "historico_status_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status" ADD CONSTRAINT "historico_status_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_acesso_secretaria" ADD CONSTRAINT "log_acesso_secretaria_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_acesso_secretaria" ADD CONSTRAINT "log_acesso_secretaria_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_acesso_secretaria" ADD CONSTRAINT "log_acesso_secretaria_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacao" ADD CONSTRAINT "notificacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

