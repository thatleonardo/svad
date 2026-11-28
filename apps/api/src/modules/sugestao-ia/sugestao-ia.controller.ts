import { Controller, Get, HttpCode, Param, ParseIntPipe, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { SugestaoIaService } from './sugestao-ia.service';

@ApiTags('ia')
@ApiBearerAuth()
@Papeis(PapelUsuario.COORDENADOR)
@Controller()
export class SugestaoIaController {
  constructor(private readonly ia: SugestaoIaService) {}

  @Get('conflitos/:id/sugestoes')
  @ApiQuery({ name: 'alocacaoId', required: false })
  sugerir(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Query('alocacaoId') alocacaoId?: string) {
    return this.ia.sugerir(u, id, alocacaoId || undefined);
  }

  @Post('sugestoes/:id/aplicar/:indice')
  aplicar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Param('indice', ParseIntPipe) indice: number) {
    return this.ia.aplicar(u, id, indice);
  }

  @Post('sugestoes/:id/descarte')
  @HttpCode(204)
  async descartar(@Param('id', ParseUUIDPipe) id: string) {
    await this.ia.descartar(id);
  }
}
