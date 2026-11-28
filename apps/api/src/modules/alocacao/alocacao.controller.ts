import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { SalvarAulaDto } from './alocacao.dto';
import { AlocacaoService } from './alocacao.service';

@ApiTags('alocacao')
@ApiBearerAuth()
@Papeis(PapelUsuario.COORDENADOR)
@Controller()
export class AlocacaoController {
  constructor(private readonly alocacao: AlocacaoService) {}

  /** Nova aula semanal na oferta. */
  @Post('ofertas/:id/alocacoes')
  adicionar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SalvarAulaDto) {
    return this.alocacao.adicionar(u, id, dto);
  }

  /** Autosave de docente, dia e horário com validação de conflito (RF-003/RF-004). */
  @Patch('alocacoes/:id')
  salvar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SalvarAulaDto) {
    return this.alocacao.salvar(u, id, dto);
  }

  /** Confirmação explícita do modal "As turmas estarão juntas nessa aula?" (RF-005). */
  @Post('alocacoes/:id/unificacao')
  unificar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SalvarAulaDto) {
    return this.alocacao.salvar(u, id, { ...dto, confirmarUnificacao: true });
  }

  @Delete('alocacoes/:id')
  remover(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.alocacao.remover(u, id);
  }

  @Get('pendencias')
  pendencias(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.alocacao.pendencias(u);
  }
}
