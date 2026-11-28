import { HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  /** RNF-005: bloqueio temporário após tentativas falhas (por e-mail). */
  private readonly tentativas = new Map<string, { falhas: number; ate: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, senha: string) {
    const chave = email.toLowerCase();
    const t = this.tentativas.get(chave);
    if (t && t.ate > Date.now()) {
      throw new NegocioException('CREDENCIAIS_INVALIDAS', 'Muitas tentativas. Aguarde alguns minutos.', {}, HttpStatus.TOO_MANY_REQUESTS);
    }
    const usuario = await this.prisma.usuario.findUnique({ where: { email: chave } });
    const ok = usuario?.ativo && (await argon2.verify(usuario.senhaHash, senha).catch(() => false));
    if (!usuario || !ok) {
      const falhas = (t?.falhas ?? 0) + 1;
      this.tentativas.set(chave, { falhas, ate: falhas >= MAX_TENTATIVAS ? Date.now() + BLOQUEIO_MS : 0 });
      throw new NegocioException('CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.', {}, HttpStatus.UNAUTHORIZED);
    }
    this.tentativas.delete(chave);
    return this.emitir({ id: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel });
  }

  async renovar(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    try {
      const p = await this.jwt.verifyAsync<{ id: string; tipo: string }>(refreshToken);
      if (p.tipo !== 'refresh') throw new Error();
      const u = await this.prisma.usuario.findUniqueOrThrow({ where: { id: p.id } });
      if (!u.ativo) throw new Error();
      return this.emitir({ id: u.id, nome: u.nome, email: u.email, papel: u.papel });
    } catch {
      throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    }
  }

  async perfil(usuario: UsuarioAutenticado) {
    const [cursos, docente] = await Promise.all([
      this.prisma.coordenacaoCurso.findMany({ where: { usuarioId: usuario.id }, include: { curso: true } }),
      this.prisma.docente.findUnique({ where: { usuarioId: usuario.id }, select: { id: true, codigo: true } }),
    ]);
    return {
      ...usuario,
      cursos: cursos.map((c) => ({ id: c.curso.id, codigo: c.curso.codigo, nome: c.curso.nome })),
      docente,
    };
  }

  private async emitir(u: UsuarioAutenticado) {
    const accessToken = await this.jwt.signAsync({ ...u, tipo: 'acesso' }, { expiresIn: process.env.JWT_EXPIRES_IN ?? '15m' });
    const refreshToken = await this.jwt.signAsync({ id: u.id, tipo: 'refresh' }, { expiresIn: process.env.REFRESH_EXPIRES_IN ?? '7d' });
    return { accessToken, refreshToken, usuario: u };
  }
}
