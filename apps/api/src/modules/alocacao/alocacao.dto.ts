import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateIf } from 'class-validator';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Autosave da aula (RF-003/RF-004). Campos ausentes não mudam; `null` limpa o campo (Rascunho).
 */
export class SalvarAulaDto {
  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsUUID()
  docenteId?: string | null;

  @ApiPropertyOptional({ nullable: true, example: 2 })
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(1) @Max(7)
  diaSemana?: number | null;

  @ApiPropertyOptional({ nullable: true, example: '19:00' })
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(HHMM, { message: 'Horário no formato HH:MM.' })
  horaInicio?: string | null;

  @ApiPropertyOptional({ nullable: true, example: '20:40' })
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(HHMM, { message: 'Horário no formato HH:MM.' })
  horaFim?: string | null;

  /** RN-003: resposta "Sim" ao modal "As turmas estarão juntas nessa aula?" */
  @IsOptional() @IsBoolean()
  confirmarUnificacao?: boolean;

  @IsOptional() @IsString() @Length(0, 300)
  observacaoUnificacao?: string;

  /** RN-015: coordenador confirma alocação fora da disponibilidade declarada. */
  @IsOptional() @IsBoolean()
  confirmarForaDisponibilidade?: boolean;
}
