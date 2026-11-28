import { Global, Module } from '@nestjs/common';
import { SecretariaController } from './secretaria.controller';
import { SecretariaService } from './secretaria.service';

/** Secretaria Acadêmica: consulta e exportação com log, apontamentos de divergência. */
@Global()
@Module({ controllers: [SecretariaController], providers: [SecretariaService], exports: [SecretariaService] })
export class SecretariaModule {}
