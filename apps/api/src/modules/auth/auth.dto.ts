import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'marina.souza@svad.edu.br' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ example: 'svad123' })
  @IsString()
  @MinLength(6, { message: 'A senha tem no mínimo 6 caracteres.' })
  senha!: string;
}
