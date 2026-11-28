import { Module } from '@nestjs/common';
import { DocentesController } from './docentes.controller';
import { DocentesService } from './docentes.service';

/** Gestão Docente: cadastro único por CPF, vínculo a cursos e inativação. */
@Module({ controllers: [DocentesController], providers: [DocentesService], exports: [DocentesService] })
export class DocentesModule {}
