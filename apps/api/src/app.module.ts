import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CommonModule } from './common/common.module';
import { FiltroErros } from './common/erros/filtro-erros';
import { MascaraCpfInterceptor } from './common/interceptors/mascara-cpf.interceptor';
import { PrismaModule } from './common/prisma/prisma.module';
import { AlocacaoModule } from './modules/alocacao/alocacao.module';
import { AuditoriaModule } from './modules/auditoria/auditoria.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogoModule } from './modules/catalogo/catalogo.module';
import { ConflitosModule } from './modules/conflitos/conflitos.module';
import { DisponibilidadeModule } from './modules/disponibilidade/disponibilidade.module';
import { DocentesModule } from './modules/docentes/docentes.module';
import { ImportacaoModule } from './modules/importacao/importacao.module';
import { NotificacoesModule } from './modules/notificacoes/notificacoes.module';
import { SecretariaModule } from './modules/secretaria/secretaria.module';
import { SemestresModule } from './modules/semestres/semestres.module';
import { SugestaoIaModule } from './modules/sugestao-ia/sugestao-ia.module';
import { TempoRealModule } from './modules/tempo-real/tempo-real.module';

/** Monólito modular (ADR-01): cada módulo de domínio é independente e só expõe seus serviços. */
@Module({
  imports: [
    EventEmitterModule.forRoot(),
    PrismaModule,
    CommonModule,
    AuthModule,
    NotificacoesModule,
    CatalogoModule,
    ImportacaoModule,
    DocentesModule,
    SemestresModule,
    DisponibilidadeModule,
    ConflitosModule,
    AlocacaoModule,
    SugestaoIaModule,
    SecretariaModule,
    AuditoriaModule,
    TempoRealModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: FiltroErros },
    { provide: APP_INTERCEPTOR, useClass: MascaraCpfInterceptor },
  ],
})
export class AppModule {}
