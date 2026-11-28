import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsUUID, Length, Matches } from 'class-validator';

export class CriarDocenteDto {
  @ApiProperty({ example: 'Ana Lima' })
  @IsString()
  @Length(3, 150, { message: 'Informe o nome completo.' })
  nome!: string;

  @ApiProperty({ example: '529.982.247-25' })
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF em formato inválido.' })
  cpf!: string;

  @ApiProperty({ example: 'ana.lima@svad.edu.br' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ description: 'Curso ao qual o docente será vinculado' })
  @IsUUID()
  cursoId!: string;
}

export class VincularDto {
  @IsUUID()
  cursoId!: string;
}
