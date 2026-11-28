import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import { Papeis } from '../../common/auth/decorators';
import { AtualizarSemestreDto, SemestreDto, SemestresService } from './semestres.service';

@ApiTags('semestres')
@ApiBearerAuth()
@Controller('semestres')
export class SemestresController {
  constructor(private readonly semestres: SemestresService) {}

  @Get('ativo')
  ativo() {
    return this.semestres.obterAtivo();
  }

  @Get()
  @Papeis(PapelUsuario.GESTAO)
  listar() {
    return this.semestres.listar();
  }

  @Post()
  @Papeis(PapelUsuario.GESTAO)
  criar(@Body() dto: SemestreDto) {
    return this.semestres.criar(dto);
  }

  @Patch(':id')
  @Papeis(PapelUsuario.GESTAO)
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarSemestreDto) {
    return this.semestres.atualizar(id, dto);
  }
}
