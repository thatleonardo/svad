import { Global, Module } from '@nestjs/common';
import { EscopoService } from './auth/escopo.service';
import { SaudeController } from './saude.controller';
import { SemestreAtivoService } from './semestre-ativo.service';

@Global()
@Module({ controllers: [SaudeController], providers: [EscopoService, SemestreAtivoService], exports: [EscopoService, SemestreAtivoService] })
export class CommonModule {}
