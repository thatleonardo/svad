import { HttpStatus, Injectable } from '@nestjs/common';
import { Semestre } from '@prisma/client';
import { NegocioException } from './erros/negocio.exception';
import { PrismaService, Tx } from './prisma/prisma.service';

@Injectable()
export class SemestreAtivoService {
  constructor(private readonly prisma: PrismaService) {}

  async obter(tx: Tx = this.prisma): Promise<Semestre> {
    const s = await tx.semestre.findFirst({ where: { ativo: true } });
    if (!s) throw new NegocioException('SEM_SEMESTRE_ATIVO', 'Não há semestre ativo. A Gestão precisa criar um.', {}, HttpStatus.UNPROCESSABLE_ENTITY);
    return s;
  }

  /** RN-005: compara só a data (o prazo vale até o fim do dia). */
  static dentroDoPrazo(prazo: Date, agora = new Date()): boolean {
    const fimDoDia = new Date(prazo);
    fimDoDia.setUTCHours(23, 59, 59, 999);
    return agora <= fimDoDia;
  }
}
