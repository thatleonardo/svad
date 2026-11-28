import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from '@nestjs/common';
import { PapelUsuario } from '@prisma/client';
import { map, Observable } from 'rxjs';
import { formatarCpf, mascararCpf } from '../util/cpf';

/**
 * RNF-006 (LGPD): todo campo `cpf` das respostas sai mascarado (***.456.789-**),
 * exceto para a Secretaria Acadêmica, que precisa do número completo.
 */
@Injectable()
export class MascaraCpfInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const papel = ctx.switchToHttp().getRequest()?.usuario?.papel;
    const completo = papel === PapelUsuario.SECRETARIA;
    return next.handle().pipe(map((dados) => percorrer(dados, completo)));
  }
}

/** Mascara recursivamente todo campo `cpf` (exportado para o filtro de erros também usar). */
export function percorrer(v: unknown, completo: boolean): unknown {
  // DEF-03: arquivos (exportação) passam direto, sem serem convertidos em objeto
  if (v instanceof StreamableFile) return v;
  if (Array.isArray(v)) return v.map((x) => percorrer(x, completo));
  if (v && typeof v === 'object' && !(v instanceof Date) && !Buffer.isBuffer(v)) {
    const saida: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      saida[k] = k === 'cpf' && typeof val === 'string' ? (completo ? formatarCpf(val) : mascararCpf(val)) : percorrer(val, completo);
    }
    return saida;
  }
  return typeof v === 'bigint' ? Number(v) : v;
}
