import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PapelUsuario } from '@prisma/client';
import { PAPEIS } from './decorators';

/** RNF-004: RBAC por rota. */
@Injectable()
export class PapeisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const papeis = this.reflector.getAllAndOverride<PapelUsuario[]>(PAPEIS, [ctx.getHandler(), ctx.getClass()]);
    if (!papeis?.length) return true;
    const usuario = ctx.switchToHttp().getRequest().usuario;
    if (!usuario || !papeis.includes(usuario.papel)) {
      throw new ForbiddenException('Seu perfil não tem acesso a esta funcionalidade.');
    }
    return true;
  }
}
