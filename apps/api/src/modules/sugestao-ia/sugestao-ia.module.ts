import { Module } from '@nestjs/common';
import { SugestaoIaController } from './sugestao-ia.controller';
import { SugestaoIaService } from './sugestao-ia.service';

/** Motor de Sugestão de Horários — IA 1 (RF-019). */
@Module({ controllers: [SugestaoIaController], providers: [SugestaoIaService] })
export class SugestaoIaModule {}
