import { Module } from '@nestjs/common';
import { SemestresController } from './semestres.controller';
import { SemestresService } from './semestres.service';

/** Semestre ativo e prazos de disponibilidade e alocação (RF-016, RN-005). */
@Module({ controllers: [SemestresController], providers: [SemestresService] })
export class SemestresModule {}
