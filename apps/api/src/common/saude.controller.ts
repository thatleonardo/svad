import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Publico } from './auth/decorators';
import { PrismaService } from './prisma/prisma.service';

/** Verificação de saúde para Docker, CI e hospedagem (checa a conexão com o banco). */
@ApiTags('saude')
@Controller('saude')
export class SaudeController {
  constructor(private readonly prisma: PrismaService) {}

  @Publico()
  @Get()
  async verificar() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', banco: 'ok', versao: process.env.npm_package_version ?? '0.4.0' };
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível.');
    }
  }
}
