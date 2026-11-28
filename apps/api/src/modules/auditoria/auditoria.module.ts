import { Module } from '@nestjs/common';
import { AuditoriaController } from './auditoria.controller';
import { AuditoriaService } from './auditoria.service';

/** Gestão Acadêmica: dashboard priorizado e auditoria (histórico, acessos, cadastrais). */
@Module({ controllers: [AuditoriaController], providers: [AuditoriaService] })
export class AuditoriaModule {}
