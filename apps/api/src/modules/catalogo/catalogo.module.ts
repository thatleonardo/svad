import { Global, Module } from '@nestjs/common';
import { OfertasController } from './ofertas.controller';
import { OfertasService } from './ofertas.service';

/** Cursos, disciplinas, ofertas e máquina de estados da oferta (RN-001). */
@Global()
@Module({ controllers: [OfertasController], providers: [OfertasService], exports: [OfertasService] })
export class CatalogoModule {}
