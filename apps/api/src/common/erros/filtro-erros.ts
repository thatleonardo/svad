import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { PapelUsuario } from '@prisma/client';
import { percorrer } from '../interceptors/mascara-cpf.interceptor';

/** Converte qualquer erro no formato único { codigo, mensagem, detalhes }. */
@Catch()
export class FiltroErros implements ExceptionFilter {
  private readonly log = new Logger('Erros');

  catch(erro: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (!res || typeof res.status !== 'function') return; // contexto WebSocket
    // DEF-01: os detalhes de erro também passam pela máscara de CPF (RNF-006)
    const req = host.switchToHttp().getRequest<Request & { usuario?: { papel: PapelUsuario } }>();
    const completo = req?.usuario?.papel === PapelUsuario.SECRETARIA;

    if (erro instanceof HttpException) {
      const corpo = erro.getResponse();
      if (typeof corpo === 'object' && corpo && 'codigo' in corpo) {
        return res.status(erro.getStatus()).json(percorrer(corpo, completo));
      }
      const msg = typeof corpo === 'string' ? corpo : (corpo as { message?: string | string[] }).message;
      return res.status(erro.getStatus()).json({
        codigo: CODIGOS_HTTP[erro.getStatus()] ?? 'ERRO',
        mensagem: Array.isArray(msg) ? msg.join('; ') : msg ?? erro.message,
        detalhes: {},
      });
    }

    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') {
      return res.status(HttpStatus.CONFLICT).json({
        codigo: 'REGISTRO_DUPLICADO',
        mensagem: 'Já existe um registro com esses dados.',
        detalhes: { campos: erro.meta?.target },
      });
    }
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2025') {
      return res.status(HttpStatus.NOT_FOUND).json({ codigo: 'NAO_ENCONTRADO', mensagem: 'Registro não encontrado.', detalhes: {} });
    }

    this.log.error(erro instanceof Error ? erro.stack : String(erro));
    return res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente novamente.', detalhes: {} });
  }
}

const CODIGOS_HTTP: Record<number, string> = {
  400: 'DADOS_INVALIDOS',
  401: 'NAO_AUTENTICADO',
  403: 'ACESSO_NEGADO',
  404: 'NAO_ENCONTRADO',
  409: 'CONFLITO',
  413: 'ARQUIVO_GRANDE',
  429: 'MUITAS_TENTATIVAS',
};
