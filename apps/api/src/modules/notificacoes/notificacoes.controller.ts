import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { UsuarioAtual } from '../../common/auth/decorators';
import { NotificacoesService } from './notificacoes.service';

@ApiTags('notificacoes')
@ApiBearerAuth()
@Controller('notificacoes')
export class NotificacoesController {
  constructor(private readonly notificacoes: NotificacoesService) {}

  @Get()
  listar(@UsuarioAtual() u: UsuarioAutenticado) {
    return this.notificacoes.listar(u.id);
  }

  @Patch(':id/lida')
  @HttpCode(204)
  async lida(@UsuarioAtual() u: UsuarioAutenticado, @Param('id', ParseUUIDPipe) id: string) {
    await this.notificacoes.marcarLida(u.id, id);
  }

  @Post('lidas')
  @HttpCode(204)
  async todas(@UsuarioAtual() u: UsuarioAutenticado) {
    await this.notificacoes.marcarTodasLidas(u.id);
  }
}
