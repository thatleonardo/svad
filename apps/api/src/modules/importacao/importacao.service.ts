import { HttpStatus, Injectable } from '@nestjs/common';
import { StatusImportacao, StatusOferta } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';
import { ErroLinha, lerPlanilha, LinhaValida, validarLinha } from './leitor-planilha';

/**
 * RF-001 / US-12: carga inicial a partir do sistema acadêmico principal.
 * Disciplina e curso são atualizados pelo código (upsert); a oferta só é criada se ainda não existir.
 */
@Injectable()
export class ImportacaoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly semestres: SemestreAtivoService,
  ) {}

  async importar(usuario: UsuarioAutenticado, arquivo: { originalname: string; buffer: Buffer } | undefined) {
    if (!arquivo) throw new NegocioException('ARQUIVO_INVALIDO', 'Envie um arquivo .csv ou .xlsx.', {}, HttpStatus.BAD_REQUEST);
    const semestre = await this.semestres.obter();
    let brutas;
    try {
      brutas = await lerPlanilha(arquivo.buffer, arquivo.originalname);
    } catch (e) {
      throw new NegocioException('ARQUIVO_INVALIDO', (e as Error).message, {}, HttpStatus.BAD_REQUEST);
    }

    const validas: LinhaValida[] = [];
    const erros: ErroLinha[] = [];
    brutas.forEach((l, i) => {
      const r = validarLinha(l, i + 2);
      if ('erro' in r) erros.push(r);
      else validas.push(r);
    });

    let novas = 0;
    await this.prisma.$transaction(
      async (tx) => {
        for (const l of validas) {
          const curso = await tx.curso.upsert({
            where: { codigo: l.codigoCurso },
            create: { codigo: l.codigoCurso, nome: l.nomeCurso },
            update: { nome: l.nomeCurso },
          });
          await tx.disciplina.upsert({
            where: { codigo: l.codigoDisciplina },
            create: { codigo: l.codigoDisciplina, nome: l.nomeDisciplina, cargaHoraria: l.cargaHoraria },
            update: { nome: l.nomeDisciplina, cargaHoraria: l.cargaHoraria },
          });
          const chave = { semestreId: semestre.id, cursoId: curso.id, disciplinaCodigo: l.codigoDisciplina, turma: l.turma };
          const existente = await tx.oferta.findUnique({ where: { semestreId_cursoId_disciplinaCodigo_turma: chave } });
          if (existente) continue;
          const oferta = await tx.oferta.create({ data: chave });
          // uma linha de aula vazia por aula semanal: o coordenador só preenche docente, dia e horário
          await tx.alocacao.createMany({
            data: Array.from({ length: l.aulasSemanais }, () => ({ ofertaId: oferta.id, semestreId: semestre.id, criadoPor: usuario.id })),
          });
          await tx.historicoStatus.create({
            data: { ofertaId: oferta.id, statusNovo: StatusOferta.NAO_INICIADO, motivo: 'Importação inicial', usuarioId: usuario.id },
          });
          novas++;
        }
      },
      { timeout: 60_000 },
    );

    const registro = await this.prisma.importacao.create({
      data: {
        arquivoNome: arquivo.originalname.slice(0, 255),
        status: StatusImportacao.CONCLUIDA,
        linhasTotal: brutas.length,
        linhasOk: validas.length,
        linhasErro: erros.length,
        erros: erros as unknown as object,
        executadaPor: usuario.id,
      },
    });
    return { ...registro, ofertasCriadas: novas };
  }

  listar() {
    return this.prisma.importacao.findMany({ orderBy: { criadaEm: 'desc' }, take: 10 });
  }
}
