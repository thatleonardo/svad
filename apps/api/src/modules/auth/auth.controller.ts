import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { Publico, UsuarioAtual } from '../../common/auth/decorators';
import { LoginDto } from './auth.dto';
import { AuthService } from './auth.service';

const COOKIE = 'svad_refresh';
const cookieOpts = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/api/v1/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { refreshToken, ...resto } = await this.auth.login(dto.email, dto.senha);
    res.cookie(COOKIE, refreshToken, cookieOpts);
    return resto;
  }

  @Publico()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { refreshToken, ...resto } = await this.auth.renovar(req.cookies?.[COOKIE]);
    res.cookie(COOKIE, refreshToken, cookieOpts);
    return resto;
  }

  @Publico()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, { path: cookieOpts.path });
  }

  @ApiBearerAuth()
  @Get('me')
  me(@UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.auth.perfil(usuario);
  }
}
