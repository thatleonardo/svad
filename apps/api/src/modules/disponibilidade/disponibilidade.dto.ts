import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, Min, ValidateNested } from 'class-validator';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class JanelaDto {
  @ApiProperty({ example: 2, description: '1 = segunda ... 7 = domingo' })
  @IsInt() @Min(1) @Max(7)
  diaSemana!: number;

  @ApiProperty({ example: '19:00' })
  @Matches(HHMM, { message: 'Horário no formato HH:MM.' })
  inicio!: string;

  @ApiProperty({ example: '20:40' })
  @Matches(HHMM, { message: 'Horário no formato HH:MM.' })
  fim!: string;
}

export class SalvarDisponibilidadeDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => JanelaDto)
  janelas!: JanelaDto[];
}

export class SolicitacaoDto {
  @IsString()
  @Length(10, 1000, { message: 'Explique o motivo em pelo menos 10 caracteres.' })
  justificativa!: string;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => JanelaDto)
  incluir: JanelaDto[] = [];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => JanelaDto)
  remover: JanelaDto[] = [];
}

export class DecisaoDto {
  @IsIn(['APROVADA', 'RECUSADA'])
  decisao!: 'APROVADA' | 'RECUSADA';

  @IsOptional() @IsString() @Length(0, 500)
  motivo?: string;
}
