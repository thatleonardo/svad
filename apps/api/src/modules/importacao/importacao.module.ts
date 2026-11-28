import { Module } from '@nestjs/common';
import { ImportacaoController } from './importacao.controller';
import { ImportacaoService } from './importacao.service';

/** Carga inicial do sistema acadêmico principal (RF-001). */
@Module({ controllers: [ImportacaoController], providers: [ImportacaoService] })
export class ImportacaoModule {}
