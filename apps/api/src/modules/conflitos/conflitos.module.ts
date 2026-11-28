import { Global, Module } from '@nestjs/common';
import { ConflitosController } from './conflitos.controller';
import { ConflitosService } from './conflitos.service';

/** Engine de Conflitos: detecção, abertura/fechamento e consulta de conflitos (RN-002, RN-004, RN-012). */
@Global()
@Module({ controllers: [ConflitosController], providers: [ConflitosService], exports: [ConflitosService] })
export class ConflitosModule {}
