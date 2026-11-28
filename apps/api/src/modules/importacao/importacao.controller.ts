import { Controller, Get, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { PapelUsuario } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Papeis, UsuarioAtual } from '../../common/auth/decorators';
import { ImportacaoService } from './importacao.service';

@ApiTags('importacoes')
@ApiBearerAuth()
@Papeis(PapelUsuario.GESTAO)
@Controller('importacoes')
export class ImportacaoController {
  constructor(private readonly importacao: ImportacaoService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { arquivo: { type: 'string', format: 'binary' } } } })
  // limite de 10 MB no upload (Documento de Arquitetura, seção 8)
  @UseInterceptors(FileInterceptor('arquivo', { limits: { fileSize: 10 * 1024 * 1024 } }))
  importar(@UsuarioAtual() u: UsuarioAutenticado, @UploadedFile() arquivo?: Express.Multer.File) {
    return this.importacao.importar(u, arquivo);
  }

  @Get()
  listar() {
    return this.importacao.listar();
  }
}
