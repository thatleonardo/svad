import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { UsuarioAutenticado } from './auth.tipos';
import { PUBLICO } from './decorators';

/** Guard global: toda rota exige token de acesso, exceto as marcadas com @Publico(). */
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(PUBLICO, [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest();
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    try {
      const p = await this.jwt.verifyAsync<UsuarioAutenticado & { tipo: string }>(token);
      if (p.tipo !== 'acesso') throw new Error('tipo');
      req.usuario = { id: p.id, nome: p.nome, email: p.email, papel: p.papel } satisfies UsuarioAutenticado;
      return true;
    } catch {
      throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    }
  }
}
