import type { Papel, StatusOferta } from '@svad/shared';

export interface Curso {
  id: string;
  codigo: string;
  nome: string;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  cursos: Curso[];
  docente: { id: string; codigo: string } | null;
}

export interface DocenteResumo {
  id: string;
  codigo: string;
  nome: string;
  status: 'ATIVO' | 'INATIVO';
}

export interface Aula {
  id: string;
  docente: DocenteResumo | null;
  diaSemana: number | null;
  horaInicio: string | null;
  horaFim: string | null;
  unificacaoId: string | null;
  foraDisponibilidade: boolean;
  conflitoId: string | null;
}

export interface Oferta {
  id: string;
  turma: string;
  status: StatusOferta;
  versao: number;
  homologadaEm: string | null;
  curso: Curso;
  disciplina: { codigo: string; nome: string; cargaHoraria: number };
  aulas: Aula[];
  bloqueiosHomologacao: string[];
}

export interface Docente extends DocenteResumo {
  cpf: string;
  email: string;
  inativadoEm: string | null;
  cursos: Curso[];
}

export interface Conflito {
  id: string;
  status: 'ABERTO' | 'RESOLVIDO';
  origem: 'SINCRONA' | 'ROTINA_ASSINCRONA';
  abertoEm: string;
  docente: { id: string; nome: string; codigo: string };
  diaSemana: number;
  horaInicio: string;
  horaFim: string;
  aulas: {
    alocacaoId: string;
    ofertaId: string;
    status: StatusOferta;
    turma: string;
    disciplina: { codigo: string; nome: string };
    curso: Curso;
    coordenacao: string[];
  }[];
}

export interface Candidato {
  diaSemana: number;
  inicio: string;
  fim: string;
  pontuacao: number;
  motivo: string;
}

export interface Janela {
  diaSemana: number;
  inicio: string;
  fim: string;
}

export interface Notificacao {
  id: string;
  tipo: string;
  titulo: string;
  mensagem: string;
  link: string | null;
  lidaEm: string | null;
  criadaEm: string;
}

export interface Semestre {
  id: string;
  codigo: string;
  dataInicio: string;
  dataFim: string;
  prazoDisponibilidade: string;
  prazoAlocacao: string;
  ativo: boolean;
  disponibilidadeAberta?: boolean;
  alocacaoAberta?: boolean;
}
