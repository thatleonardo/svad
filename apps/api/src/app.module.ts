import { Module } from '@nestjs/common';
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

/** Monólito modular (ADR-01): cada módulo de domínio é independente e só expõe seus serviços. */
@Module({
  imports: [
    AuthModule,
    ImportacaoModule,
    DocentesModule,
    CatalogoModule,
    SemestresModule,
    DisponibilidadeModule,
    AlocacaoModule,
    ConflitosModule,
    SugestaoIaModule,
    SecretariaModule,
    AuditoriaModule,
    NotificacoesModule,
  ],
})
export class AppModule {}
