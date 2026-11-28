/**
 * Dados de demonstração (todos FICTÍCIOS — RNF-006: nunca usar dados pessoais reais).
 * Senha de todas as contas: svad123
 *
 * Cenário igual ao dos protótipos (artefato 04): Engenharia de Software com ofertas em todos os
 * status, um conflito aberto entre Eng. de Software e Ciência da Computação (Ana Lima, terça 19:00)
 * e uma solicitação de alteração fora do prazo pendente.
 */
import { PapelUsuario, PrismaClient, StatusConflito, StatusOferta } from '@prisma/client';
import * as argon2 from 'argon2';

const t = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, h, m));
};

/** Gera CPF fictício válido a partir de 9 dígitos base. */
function cpf(base: string): string {
  const d = (b: string, p: number) => {
    const r = ([...b].reduce((s, x, i) => s + Number(x) * (p - i), 0) * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = d(base, 10);
  return base + d1 + d(base + d1, 11);
}

/** Popula o banco com o cenário de demonstração (usado também pelos testes de integração). */
export async function popular(prisma: PrismaClient, opcoes: { prazoAberto?: boolean } = {}) {
  if ((await prisma.usuario.count()) > 0) {
    console.log('Banco já possui dados — seed ignorado.');
    return;
  }
  const senhaHash = await argon2.hash('svad123');
  const usuario = (nome: string, email: string, papel: PapelUsuario) =>
    prisma.usuario.create({ data: { nome, email, papel, senhaHash } });

  const helena = await usuario('Helena Prado', 'helena.prado@svad.edu.br', PapelUsuario.GESTAO);
  await usuario('Carlos Mendes', 'carlos.mendes@svad.edu.br', PapelUsuario.SECRETARIA);
  const coord = {
    ESW: await usuario('Marina Souza', 'marina.souza@svad.edu.br', PapelUsuario.COORDENADOR),
    CCO: await usuario('João Ferreira', 'joao.ferreira@svad.edu.br', PapelUsuario.COORDENADOR),
    SIN: await usuario('Pedro Lins', 'pedro.lins@svad.edu.br', PapelUsuario.COORDENADOR),
    ARQ: await usuario('Lúcia Rocha', 'lucia.rocha@svad.edu.br', PapelUsuario.COORDENADOR),
    ADM: await usuario('Clara Dias', 'clara.dias@svad.edu.br', PapelUsuario.COORDENADOR),
  };

  const semestre = await prisma.semestre.create({
    data: {
      codigo: '2027.1',
      dataInicio: new Date('2027-02-08'),
      dataFim: new Date('2027-06-30'),
      // prazos relativos à data atual, para a demonstração funcionar em qualquer dia
      prazoDisponibilidade: new Date(Date.now() + (opcoes.prazoAberto === false ? -1 : 12) * 86_400_000),
      prazoAlocacao: new Date(Date.now() + 22 * 86_400_000),
      ativo: true,
    },
  });

  const nomesCurso = {
    ESW: 'Engenharia de Software',
    CCO: 'Ciência da Computação',
    SIN: 'Sistemas de Informação',
    ARQ: 'Arquitetura e Urbanismo',
    ADM: 'Administração',
  } as const;
  const cursos: Record<string, { id: string }> = {};
  for (const [codigo, nome] of Object.entries(nomesCurso)) {
    cursos[codigo] = await prisma.curso.create({ data: { codigo, nome } });
    await prisma.coordenacaoCurso.create({ data: { cursoId: cursos[codigo].id, usuarioId: coord[codigo as keyof typeof coord].id } });
  }

  // Professores (alguns com conta de acesso)
  const profDados = [
    ['Ana Lima', 'ana.lima', '529982247', true, ['ESW', 'CCO', 'SIN']],
    ['Rafael Costa', 'rafael.costa', '987654321', true, ['ESW', 'SIN']],
    ['Paula Nunes', 'paula.nunes', '111444777', true, ['ESW']],
    ['Bruno Alves', 'bruno.alves', '222555888', true, ['ESW']],
    ['Tiago Melo', 'tiago.melo', '333666999', false, ['CCO']],
    ['Renata Cruz', 'renata.cruz', '444777000', false, ['CCO', 'SIN']],
    ['Marcos Viana', 'marcos.viana', '555888111', false, ['SIN', 'ADM']],
    ['Sofia Ramos', 'sofia.ramos', '666999222', false, ['ARQ']],
    ['Eduardo Pires', 'eduardo.pires', '777000333', false, ['ADM']],
  ] as const;
  const prof: Record<string, { id: string }> = {};
  for (const [nome, login, base, temConta, cursosProf] of profDados) {
    const conta = temConta ? await usuario(nome, `${login}@svad.edu.br`, PapelUsuario.PROFESSOR) : null;
    prof[login] = await prisma.docente.create({
      data: {
        nome,
        cpf: cpf(base),
        email: `${login}@svad.edu.br`,
        usuarioId: conta?.id,
        criadoPor: helena.id,
        cursos: { create: cursosProf.map((c) => ({ cursoId: cursos[c].id, vinculadoPor: helena.id })) },
      },
    });
  }

  // Disponibilidades (dia: 1 = segunda)
  const disp: Record<string, [number, string, string][]> = {
    'ana.lima': [[1, '20:50', '22:30'], [2, '19:00', '22:30'], [3, '19:00', '20:40'], [4, '19:00', '22:30'], [5, '19:00', '20:40']],
    'rafael.costa': [[1, '19:00', '22:30'], [2, '19:00', '22:30'], [4, '19:00', '22:30']],
    'paula.nunes': [[3, '19:00', '22:30'], [5, '19:00', '22:30']],
    'bruno.alves': [[3, '19:00', '22:30'], [5, '19:00', '22:30']],
    'tiago.melo': [[1, '19:00', '22:30'], [2, '19:00', '22:30'], [3, '19:00', '22:30']],
    'renata.cruz': [[2, '19:00', '22:30'], [4, '19:00', '22:30'], [5, '19:00', '22:30']],
    'marcos.viana': [[1, '19:00', '22:30'], [3, '19:00', '22:30'], [5, '19:00', '22:30']],
  };
  for (const [login, janelas] of Object.entries(disp)) {
    await prisma.disponibilidade.createMany({
      data: janelas.map(([dia, i, f]) => ({ docenteId: prof[login].id, semestreId: semestre.id, diaSemana: dia, horaInicio: t(i), horaFim: t(f) })),
    });
  }

  // Disciplinas e ofertas. Aula: [professor, dia, início, fim] ou null (vazia)
  type Aula = [string, number, string, string] | null | [string, number | null, null, null];
  const ofertas: [string, string, string, number, string, StatusOferta, Aula[]][] = [
    ['ESW', 'ESW101', 'Algoritmos e Programação', 40, 'A', StatusOferta.EM_CONFLITO, [['ana.lima', 2, '19:00', '20:40']]],
    ['ESW', 'ESW101', 'Algoritmos e Programação', 40, 'B', StatusOferta.RASCUNHO, [['ana.lima', 4, '19:00', '20:40']]],
    ['ESW', 'ESW102', 'Banco de Dados I', 40, 'A', StatusOferta.HOMOLOGADO, [['rafael.costa', 1, '19:00', '20:40']]],
    ['ESW', 'ESW103', 'Engenharia de Requisitos', 40, 'A', StatusOferta.HOMOLOGADO, [['paula.nunes', 3, '20:50', '22:30']]],
    ['ESW', 'ESW104', 'Estruturas de Dados', 80, 'A', StatusOferta.NAO_INICIADO, [null, null]],
    ['ESW', 'ESW105', 'Interação Humano-Computador', 40, 'A', StatusOferta.RASCUNHO, [['bruno.alves', 5, null, null]]],
    ['ESW', 'ESW106', 'Arquitetura de Software', 40, 'A', StatusOferta.NAO_INICIADO, [null]],
    ['CCO', 'CCO101', 'Lógica de Programação', 40, 'C', StatusOferta.EM_CONFLITO, [['ana.lima', 2, '19:00', '20:40']]],
    ['CCO', 'CCO102', 'Cálculo I', 80, 'A', StatusOferta.RASCUNHO, [['tiago.melo', 1, '19:00', '20:40'], ['tiago.melo', 3, '19:00', '20:40']]],
    ['CCO', 'CCO103', 'Sistemas Operacionais', 40, 'A', StatusOferta.NAO_INICIADO, [null]],
    ['CCO', 'CCO104', 'Estatística', 40, 'A', StatusOferta.HOMOLOGADO, [['renata.cruz', 4, '19:00', '20:40']]],
    ['SIN', 'SIN201', 'Banco de Dados', 40, 'B', StatusOferta.HOMOLOGADO, [['rafael.costa', 2, '20:50', '22:30']]],
    ['SIN', 'SIN202', 'Algoritmos Avançados', 40, 'A', StatusOferta.HOMOLOGADO, [['ana.lima', 1, '20:50', '22:30']]],
    ['SIN', 'SIN203', 'Redes de Computadores', 40, 'A', StatusOferta.RASCUNHO, [['marcos.viana', 3, '19:00', '20:40']]],
    ['ARQ', 'ARQ101', 'Desenho Arquitetônico', 40, 'A', StatusOferta.NAO_INICIADO, [null]],
    ['ARQ', 'ARQ102', 'História da Arquitetura', 40, 'A', StatusOferta.RASCUNHO, [['sofia.ramos', null, null, null]]],
    ['ADM', 'ADM101', 'Teoria Geral da Administração', 40, 'A', StatusOferta.HOMOLOGADO, [['eduardo.pires', 2, '19:00', '20:40']]],
    ['ADM', 'ADM102', 'Contabilidade', 40, 'A', StatusOferta.HOMOLOGADO, [['marcos.viana', 5, '20:50', '22:30']]],
  ];

  const aulasConflito: string[] = [];
  for (const [curso, codigo, nome, ch, turma, status, aulas] of ofertas) {
    await prisma.disciplina.upsert({ where: { codigo }, create: { codigo, nome, cargaHoraria: ch }, update: {} });
    const homologada = status === StatusOferta.HOMOLOGADO;
    const o = await prisma.oferta.create({
      data: {
        semestreId: semestre.id,
        cursoId: cursos[curso].id,
        disciplinaCodigo: codigo,
        turma,
        status,
        homologadaEm: homologada ? new Date('2026-11-20T14:00:00Z') : null,
        homologadaPor: homologada ? coord[curso as keyof typeof coord].id : null,
      },
    });
    await prisma.historicoStatus.create({
      data: { ofertaId: o.id, statusNovo: StatusOferta.NAO_INICIADO, motivo: 'Importação inicial', usuarioId: helena.id, ocorridoEm: new Date('2026-11-01T09:00:00Z') },
    });
    if (status !== StatusOferta.NAO_INICIADO) {
      await prisma.historicoStatus.create({
        data: {
          ofertaId: o.id,
          statusAnterior: StatusOferta.NAO_INICIADO,
          statusNovo: homologada ? StatusOferta.RASCUNHO : status,
          motivo: status === StatusOferta.EM_CONFLITO ? 'Conflito detectado' : 'Alocação de docente',
          usuarioId: coord[curso as keyof typeof coord].id,
          ocorridoEm: new Date('2026-11-12T10:00:00Z'),
        },
      });
      if (homologada) {
        await prisma.historicoStatus.create({
          data: { ofertaId: o.id, statusAnterior: StatusOferta.RASCUNHO, statusNovo: StatusOferta.HOMOLOGADO, motivo: 'Homologação', usuarioId: coord[curso as keyof typeof coord].id, ocorridoEm: new Date('2026-11-20T14:00:00Z') },
        });
      }
    }
    for (const a of aulas) {
      const aula = await prisma.alocacao.create({
        data: {
          ofertaId: o.id,
          semestreId: semestre.id,
          criadoPor: coord[curso as keyof typeof coord].id,
          docenteId: a ? prof[a[0]].id : null,
          diaSemana: a?.[1] ?? null,
          horaInicio: a?.[2] ? t(a[2]) : null,
          horaFim: a?.[3] ? t(a[3]) : null,
        },
      });
      if (status === StatusOferta.EM_CONFLITO) aulasConflito.push(aula.id);
    }
  }

  // Conflito aberto: Ana Lima, terça 19:00–20:40, Eng. de Software × Ciência da Computação (RN-002)
  await prisma.conflito.create({
    data: {
      semestreId: semestre.id,
      docenteId: prof['ana.lima'].id,
      diaSemana: 2,
      horaInicio: t('19:00'),
      horaFim: t('20:40'),
      status: StatusConflito.ABERTO,
      origem: 'SINCRONA',
      alocacoes: { create: aulasConflito.map((alocacaoId) => ({ alocacaoId })) },
    },
  });

  // Solicitação fora do prazo pendente (RN-005)
  await prisma.solicitacaoAlteracao.create({
    data: {
      docenteId: prof['bruno.alves'].id,
      semestreId: semestre.id,
      justificativa: 'Mudança de horário em outro vínculo empregatício a partir de fevereiro.',
      alteracao: { incluir: [{ diaSemana: 3, inicio: '19:00', fim: '20:40' }], remover: [{ diaSemana: 5, inicio: '19:00', fim: '20:40' }] },
    },
  });

  console.log('Seed concluído: 5 cursos, 18 ofertas, 9 docentes. Senha de todas as contas: svad123');
}

if (require.main === module) {
  const prisma = new PrismaClient();
  popular(prisma)
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
