import { Global, Module } from '@nestjs/common';
import { AlocacaoController } from './alocacao.controller';
import { AlocacaoService } from './alocacao.service';

/** Alocação docente: autosave, validação em tempo real, unificação de turmas e pendências. */
@Global()
@Module({ controllers: [AlocacaoController], providers: [AlocacaoService], exports: [AlocacaoService] })
export class AlocacaoModule {}
