import { Global, Module } from '@nestjs/common';
import { DisponibilidadeController } from './disponibilidade.controller';
import { DisponibilidadeService } from './disponibilidade.service';

/** Módulo do Professor: disponibilidade, solicitações fora do prazo e agenda. */
@Global()
@Module({ controllers: [DisponibilidadeController], providers: [DisponibilidadeService], exports: [DisponibilidadeService] })
export class DisponibilidadeModule {}
