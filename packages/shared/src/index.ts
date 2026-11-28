/** Tipos e regras compartilhados entre apps/api e apps/web. */
export * from './horario';

/** RN-001: status da oferta. */
export enum StatusOferta {
  NAO_INICIADO = 'NAO_INICIADO',
  RASCUNHO = 'RASCUNHO',
  EM_CONFLITO = 'EM_CONFLITO',
  HOMOLOGADO = 'HOMOLOGADO',
}

export enum Papel {
  COORDENADOR = 'COORDENADOR',
  PROFESSOR = 'PROFESSOR',
  SECRETARIA = 'SECRETARIA',
  GESTAO = 'GESTAO',
}

/** Códigos de erro de negócio retornados pela API (Documento de Arquitetura, seção 6.1). */
export type CodigoErro =
  | 'CONFLITO_HOMOLOGADO'
  | 'UNIFICACAO_NECESSARIA'
  | 'DOCENTE_INATIVO'
  | 'DOCENTE_NAO_VINCULADO'
  | 'FORA_DISPONIBILIDADE'
  | 'OFERTA_HOMOLOGADA'
  | 'HOMOLOGACAO_BLOQUEADA'
  | 'CPF_INVALIDO'
  | 'CPF_JA_CADASTRADO'
  | 'PRAZO_ENCERRADO'
  | 'FORA_DO_ESCOPO'
  | 'CREDENCIAIS_INVALIDAS'
  | 'ARQUIVO_INVALIDO'
  | 'SEM_SEMESTRE_ATIVO';

export const NOMES_DIA = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;
