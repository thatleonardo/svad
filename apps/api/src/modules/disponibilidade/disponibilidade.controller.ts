import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario, StatusSolicitacao } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { DecisaoDto, SalvarDisponibilidadeDto, SolicitacaoDto } from './disponibilidade.dto';
import { DisponibilidadeService } from './disponibilidade.service';

@ApiTags('professor')
@ApiBearerAuth()
@Controller()
export class DisponibilidadeController {
  constructor(private readonly disp: DisponibilidadeService) {}

  @Get('me/disponibilidade')
  @Papeis(PapelUsuario.PROFESSOR)
  minha(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.disp.minha(u);
  }

  @Put('me/disponibilidade')
  @Papeis(PapelUsuario.PROFESSOR)
  salvar(@UsuarioAtual() u: UsuarioAutenticado, @Body() dto: SalvarDisponibilidadeDto) {
    return this.disp.salvar(u, dto.janelas);
  }

  @Post('me/solicitacoes')
  @Papeis(PapelUsuario.PROFESSOR)
  solicitar(@UsuarioAtual() u: UsuarioAutenticado, @Body() dto: SolicitacaoDto) {
    return this.disp.solicitar(u, dto);
  }

  @Get('me/solicitacoes')
  @Papeis(PapelUsuario.PROFESSOR)
  minhasSolicitacoes(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.disp.minhasSolicitacoes(u);
  }

  @Get('me/agenda')
  @Papeis(PapelUsuario.PROFESSOR)
  agenda(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.disp.agenda(u);
  }

  @Get('solicitacoes')
  @Papeis(PapelUsuario.COORDENADOR)
  @ApiQuery({ name: 'status', required: false, enum: StatusSolicitacao })
  solicitacoes(@UsuarioAtual() u: UsuarioAutenticado, @Query('status') status?: StatusSolicitacao) {
    return this.disp.paraCoordenador(u, status);
  }

  @Patch('solicitacoes/:id')
  @Papeis(PapelUsuario.COORDENADOR)
  decidir(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DecisaoDto) {
    return this.disp.decidir(u, id, dto);
  }

  @Get('docentes/:id/disponibilidade')
  @Papeis(PapelUsuario.COORDENADOR, PapelUsuario.GESTAO)
  doDocente(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.disp.paraAlocacao(u, id);
  }
}
