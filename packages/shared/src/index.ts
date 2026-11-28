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
  | 'FORA_DISPONIBILIDADE'
  | 'OFERTA_HOMOLOGADA'
  | 'CPF_JA_CADASTRADO';
