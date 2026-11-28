import { Body, Controller, Get, Ip, Param, ParseUUIDPipe, Post, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario, StatusApontamento, TipoApontamento } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import type { Response } from 'express';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { SecretariaService } from './secretaria.service';

class ApontamentoDto {
  @IsEnum(TipoApontamento)
  tipo!: TipoApontamento;

  @IsString()
  @Length(5, 1000, { message: 'Descreva a divergência.' })
  descricao!: string;

  @IsOptional() @IsUUID()
  docenteId?: string;
}

@ApiTags('secretaria')
@ApiBearerAuth()
@Controller()
export class SecretariaController {
  constructor(private readonly secretaria: SecretariaService) {}

  @Get('secretaria/cursos/:id/homologadas')
  @Papeis(PapelUsuario.SECRETARIA)
  homologadas(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Ip() ip: string) {
    return this.secretaria.homologadas(u, id, ip);
  }

  @Get('secretaria/cursos/:id/exportacao')
  @Papeis(PapelUsuario.SECRETARIA)
  @ApiQuery({ name: 'formato', required: false, enum: ['xlsx', 'csv'] })
  async exportar(
    @UsuarioAtual() u: UsuarioAutenticado,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('formato') formato: 'xlsx' | 'csv' = 'xlsx',
    @Ip() ip: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const arq = await this.secretaria.exportar(u, id, formato === 'csv' ? 'csv' : 'xlsx', ip);
    res.set({ 'Content-Type': arq.tipo, 'Content-Disposition': `attachment; filename="${arq.nome}"` });
    return new StreamableFile(arq.conteudo);
  }

  @Post('ofertas/:id/apontamentos')
  @Papeis(PapelUsuario.SECRETARIA)
  apontar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ApontamentoDto) {
    return this.secretaria.apontar(u, id, dto);
  }

  @Get('apontamentos')
  @Papeis(PapelUsuario.SECRETARIA, PapelUsuario.GESTAO)
  @ApiQuery({ name: 'status', required: false, enum: StatusApontamento })
  apontamentos(@Query('status') status?: StatusApontamento) {
    return this.secretaria.apontamentos(status);
  }
}
