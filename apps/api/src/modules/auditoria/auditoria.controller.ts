import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import { Papeis } from '../../common/auth/decorators';
import { AuditoriaService } from './auditoria.service';

@ApiTags('gestao')
@ApiBearerAuth()
@Papeis(PapelUsuario.GESTAO)
@Controller('gestao')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get('dashboard')
  dashboard() {
    return this.auditoria.dashboard();
  }

  @Get('auditoria/historico')
  @ApiQuery({ name: 'cursoId', required: false })
  @ApiQuery({ name: 'dias', required: false })
  historico(@Query('cursoId') cursoId?: string, @Query('dias', new ParseIntPipe({ optional: true })) dias?: number) {
    return this.auditoria.historico({ cursoId: cursoId || undefined, dias });
  }

  @Get('auditoria/acessos')
  @ApiQuery({ name: 'cursoId', required: false })
  @ApiQuery({ name: 'dias', required: false })
  acessos(@Query('cursoId') cursoId?: string, @Query('dias', new ParseIntPipe({ optional: true })) dias?: number) {
    return this.auditoria.acessos({ cursoId: cursoId || undefined, dias });
  }

  @Get('auditoria/cadastrais')
  @ApiQuery({ name: 'cursoId', required: false })
  @ApiQuery({ name: 'dias', required: false })
  cadastrais(@Query('cursoId') cursoId?: string, @Query('dias', new ParseIntPipe({ optional: true })) dias?: number) {
    return this.auditoria.cadastrais({ cursoId: cursoId || undefined, dias });
  }
}
