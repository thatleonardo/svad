-- Regras que o Prisma não expressa no schema (artefato 03, seção 6 — "Como o banco garante as regras").

-- Restrições de domínio
ALTER TABLE "docente"   ADD CONSTRAINT ck_docente_cpf CHECK (cpf ~ '^[0-9]{11}$');
ALTER TABLE "docente"   ADD CONSTRAINT ck_docente_inativacao CHECK ((status = 'INATIVO') = (inativado_em IS NOT NULL));
ALTER TABLE "disciplina" ADD CONSTRAINT ck_disciplina_ch CHECK (carga_horaria > 0);
ALTER TABLE "semestre"  ADD CONSTRAINT ck_semestre_datas CHECK (data_fim > data_inicio);
ALTER TABLE "disponibilidade" ADD CONSTRAINT ck_disp_dia CHECK (dia_semana BETWEEN 1 AND 7);
ALTER TABLE "disponibilidade" ADD CONSTRAINT ck_disp_hora CHECK (hora_fim > hora_inicio);
ALTER TABLE "alocacao"  ADD CONSTRAINT ck_aloc_dia CHECK (dia_semana IS NULL OR dia_semana BETWEEN 1 AND 7);
ALTER TABLE "alocacao"  ADD CONSTRAINT ck_aloc_hora CHECK (hora_inicio IS NULL OR hora_fim IS NULL OR hora_fim > hora_inicio);

-- Chaves estrangeiras de autoria
ALTER TABLE "docente" ADD CONSTRAINT fk_docente_criado_por FOREIGN KEY (criado_por) REFERENCES "usuario"(id);
ALTER TABLE "docente" ADD CONSTRAINT fk_docente_inativado_por FOREIGN KEY (inativado_por) REFERENCES "usuario"(id);

-- No máximo um semestre ativo
CREATE UNIQUE INDEX ux_semestre_ativo ON "semestre" (ativo) WHERE ativo;

-- Índice da Engine de Conflitos (RNF-001)
CREATE INDEX ix_alocacao_conflito ON "alocacao" (docente_id, semestre_id, dia_semana)
  WHERE docente_id IS NOT NULL AND dia_semana IS NOT NULL;

-- Conflitos abertos e notificações não lidas
CREATE INDEX ix_conflito_aberto ON "conflito" (docente_id) WHERE status = 'ABERTO';
CREATE INDEX ix_notif_nao_lidas ON "notificacao" (usuario_id) WHERE lida_em IS NULL;

-- RN-007 / RNF-007: tabelas de auditoria somente-inclusão
CREATE OR REPLACE FUNCTION bloqueia_alteracao() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Tabela % é somente-inclusão (auditoria)', TG_TABLE_NAME;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER tg_hist_imutavel BEFORE UPDATE OR DELETE ON "historico_status"
  FOR EACH ROW EXECUTE FUNCTION bloqueia_alteracao();
CREATE TRIGGER tg_log_imutavel BEFORE UPDATE OR DELETE ON "log_acesso_secretaria"
  FOR EACH ROW EXECUTE FUNCTION bloqueia_alteracao();
