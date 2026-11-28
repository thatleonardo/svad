import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from './auth.tipos';

export const PUBLICO = 'publico';
export const PAPEIS = 'papeis';

/** Rota sem autenticação (ex.: login). */
export const Publico = () => SetMetadata(PUBLICO, true);

/** RNF-004: restringe a rota aos papéis informados. */
export const Papeis = (...papeis: PapelUsuario[]) => SetMetadata(PAPEIS, papeis);

/** Injeta o usuário autenticado no handler. */
export const UsuarioAtual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioAutenticado => ctx.switchToHttp().getRequest().usuario,
);
