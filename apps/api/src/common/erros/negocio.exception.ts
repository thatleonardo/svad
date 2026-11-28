import { HttpException, HttpStatus } from '@nestjs/common';
import type { CodigoErro } from '@svad/shared';

/**
 * Erro de regra de negócio. O front-end usa `codigo` para decidir o que mostrar
 * (modal de unificação, chamado, conflito...). Formato definido no Documento de Arquitetura, seção 6.1.
 */
export class NegocioException extends HttpException {
  constructor(
    readonly codigo: CodigoErro,
    mensagem: string,
    readonly detalhes: Record<string, unknown> = {},
    status: HttpStatus = HttpStatus.CONFLICT,
  ) {
    super({ codigo, mensagem, detalhes }, status);
  }
}
