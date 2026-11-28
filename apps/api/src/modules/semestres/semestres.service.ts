import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IsBoolean, IsDateString, IsOptional, Matches } from 'class-validator';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';

export class SemestreDto {
  @Matches(/^\d{4}\.[12]$/, { message: 'Código no formato AAAA.1 ou AAAA.2.' })
  codigo!: string;

  @IsDateString() dataInicio!: string;
  @IsDateString() dataFim!: string;
  @IsDateString() prazoDisponibilidade!: string;
  @IsDateString() prazoAlocacao!: string;

  @IsOptional() @IsBoolean() ativo?: boolean;
}

export class AtualizarSemestreDto {
  @IsOptional() @IsDateString() dataInicio?: string;
  @IsOptional() @IsDateString() dataFim?: string;
  @IsOptional() @IsDateString() prazoDisponibilidade?: string;
  @IsOptional() @IsDateString() prazoAlocacao?: string;
  @IsOptional() @IsBoolean() ativo?: boolean;
}

/** RF-016: semestre e prazos (Gestão Acadêmica). */
@Injectable()
export class SemestresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ativo: SemestreAtivoService,
  ) {}

  async obterAtivo() {
    const s = await this.ativo.obter();
    return {
      ...s,
      disponibilidadeAberta: SemestreAtivoService.dentroDoPrazo(s.prazoDisponibilidade),
      alocacaoAberta: SemestreAtivoService.dentroDoPrazo(s.prazoAlocacao),
    };
  }

  listar() {
    return this.prisma.semestre.findMany({ orderBy: { codigo: 'desc' } });
  }

  async criar(dto: SemestreDto) {
    validarDatas(dto);
    return this.prisma.$transaction(async (tx) => {
      if (dto.ativo) await tx.semestre.updateMany({ where: { ativo: true }, data: { ativo: false } });
      return tx.semestre.create({ data: converter(dto) as Prisma.SemestreCreateInput });
    });
  }

  async atualizar(id: string, dto: AtualizarSemestreDto) {
    const atual = await this.prisma.semestre.findUniqueOrThrow({ where: { id } });
    validarDatas({
      dataInicio: dto.dataInicio ?? atual.dataInicio.toISOString(),
      dataFim: dto.dataFim ?? atual.dataFim.toISOString(),
    });
    return this.prisma.$transaction(async (tx) => {
      if (dto.ativo) await tx.semestre.updateMany({ where: { ativo: true, id: { not: id } }, data: { ativo: false } });
      return tx.semestre.update({ where: { id }, data: converter(dto) });
    });
  }
}

function validarDatas(d: { dataInicio?: string; dataFim?: string }) {
  if (d.dataInicio && d.dataFim && new Date(d.dataFim) <= new Date(d.dataInicio)) {
    throw new NegocioException('PRAZO_ENCERRADO', 'A data de fim deve ser posterior à de início.', {}, HttpStatus.BAD_REQUEST);
  }
}

function converter(dto: object) {
  const datas = ['dataInicio', 'dataFim', 'prazoDisponibilidade', 'prazoAlocacao'];
  return Object.fromEntries(
    Object.entries(dto)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, datas.includes(k) ? new Date(v as string) : v]),
  );
}
