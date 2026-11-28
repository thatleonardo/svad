import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { CriarDocenteDto, VincularDto } from './docentes.dto';
import { DocentesService } from './docentes.service';

@ApiTags('docentes')
@ApiBearerAuth()
@Controller('docentes')
export class DocentesController {
  constructor(private readonly docentes: DocentesService) {}

  @Get()
  @Papeis(PapelUsuario.COORDENADOR, PapelUsuario.SECRETARIA, PapelUsuario.GESTAO)
  @ApiQuery({ name: 'cursoId', required: false })
  @ApiQuery({ name: 'busca', required: false })
  listar(@UsuarioAtual() u: UsuarioAutenticado, @Query('cursoId') cursoId?: string, @Query('busca') busca?: string) {
    return this.docentes.listar(u, { cursoId, busca });
  }

  @Get('cpf/:cpf')
  @Papeis(PapelUsuario.COORDENADOR, PapelUsuario.SECRETARIA)
  buscarPorCpf(@Param('cpf') cpf: string) {
    return this.docentes.buscarPorCpf(cpf).then((d) => ({ encontrado: !!d, docente: d }));
  }

  @Post()
  @Papeis(PapelUsuario.COORDENADOR)
  criar(@UsuarioAtual() u: UsuarioAutenticado, @Body() dto: CriarDocenteDto) {
    return this.docentes.criar(u, dto);
  }

  @Post(':id/vinculos')
  @Papeis(PapelUsuario.COORDENADOR)
  vincular(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: VincularDto) {
    return this.docentes.vincular(u, id, dto.cursoId);
  }

  @Patch(':id/inativacao')
  @Papeis(PapelUsuario.SECRETARIA)
  inativar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.docentes.inativar(u, id);
  }
}
