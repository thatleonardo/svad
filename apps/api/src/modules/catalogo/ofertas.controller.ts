import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario, StatusOferta } from '@prisma/client';
import { IsString, Length } from 'class-validator';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { OfertasService } from './ofertas.service';

class ReaberturaDto {
  @IsString()
  @Length(3, 30, { message: 'Informe o número do chamado.' })
  numeroChamado!: string;
}

@ApiTags('ofertas')
@ApiBearerAuth()
@Controller()
export class OfertasController {
  constructor(private readonly ofertas: OfertasService) {}

  @Get('cursos')
  cursos(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.ofertas.cursos(u);
  }

  @Get('ofertas')
  @Papeis(PapelUsuario.COORDENADOR, PapelUsuario.GESTAO)
  @ApiQuery({ name: 'status', required: false, enum: StatusOferta })
  listar(
    @UsuarioAtual() u: UsuarioAutenticado,
    @Query('cursoId', ParseUUIDPipe) cursoId: string,
    @Query('status') status?: StatusOferta,
  ) {
    return this.ofertas.listar(u, cursoId, status);
  }

  @Get('ofertas/:id')
  @Papeis(PapelUsuario.COORDENADOR, PapelUsuario.GESTAO)
  detalhar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.ofertas.detalhar(u, id);
  }

  @Post('ofertas/:id/homologacao')
  @Papeis(PapelUsuario.COORDENADOR)
  homologar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.ofertas.homologar(u, id);
  }

  @Post('cursos/:id/homologacao')
  @Papeis(PapelUsuario.COORDENADOR)
  homologarCurso(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.ofertas.homologarCurso(u, id);
  }

  @Post('ofertas/:id/reabertura')
  @Papeis(PapelUsuario.GESTAO)
  reabrir(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReaberturaDto) {
    return this.ofertas.reabrir(u, id, dto.numeroChamado);
  }
}
