import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { JwtGuard } from '../../common/auth/jwt.guard';
import { PapeisGuard } from '../../common/auth/papeis.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/** Autenticação (RF-024) e RBAC (RNF-004). Os guards valem para a aplicação inteira. */
@Module({
  imports: [
    JwtModule.register({ global: true, secret: process.env.JWT_SECRET ?? 'desenvolvimento-troque-este-segredo' }),
  ],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: JwtGuard }, { provide: APP_GUARD, useClass: PapeisGuard }],
})
export class AuthModule {}
