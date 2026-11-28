import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { ConflitosService } from './conflitos.service';

@ApiTags('conflitos')
@ApiBearerAuth()
@Papeis(PapelUsuario.COORDENADOR, PapelUsuario.GESTAO)
@Controller('conflitos')
export class ConflitosController {
  constructor(private readonly conflitos: ConflitosService) {}

  /** RF-020: conflitos abertos dos cursos do coordenador (Gestão vê todos). */
  @Get()
  listar(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.conflitos.listar(u);
  }

  @Get(':id')
  detalhar(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    return this.conflitos.detalhar(u, id);
  }
}
