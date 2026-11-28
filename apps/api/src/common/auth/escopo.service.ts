import { HttpStatus, Injectable } from '@nestjs/common';
import { PapelUsuario } from '@prisma/client';
import { NegocioException } from '../erros/negocio.exception';
import { PrismaService, Tx } from '../prisma/prisma.service';
import type { UsuarioAutenticado } from './auth.tipos';

/** RNF-004 (escopo): coordenador só altera ofertas dos próprios cursos. */
@Injectable()
export class EscopoService {
  constructor(private readonly prisma: PrismaService) {}

  async cursosDoCoordenador(usuarioId: string, tx: Tx = this.prisma): Promise<string[]> {
    const linhas = await tx.coordenacaoCurso.findMany({ where: { usuarioId }, select: { cursoId: true } });
    return linhas.map((l) => l.cursoId);
  }

  async garantirCurso(usuario: UsuarioAutenticado, cursoId: string, tx: Tx = this.prisma): Promise<void> {
    if (usuario.papel !== PapelUsuario.COORDENADOR) return; // Gestão/Secretaria controlados por @Papeis
    const cursos = await this.cursosDoCoordenador(usuario.id, tx);
    if (!cursos.includes(cursoId)) {
      throw new NegocioException('FORA_DO_ESCOPO', 'Você só pode alterar ofertas dos cursos que coordena.', {}, HttpStatus.FORBIDDEN);
    }
  }

  async docenteDoUsuario(usuarioId: string, tx: Tx = this.prisma): Promise<string> {
    const d = await tx.docente.findUnique({ where: { usuarioId }, select: { id: true } });
    if (!d) throw new NegocioException('FORA_DO_ESCOPO', 'Sua conta não está associada a um docente.', {}, HttpStatus.FORBIDDEN);
    return d.id;
  }
}
