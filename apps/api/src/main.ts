import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { servirFrontEnd } from './common/front-end';
import { origensPermitidas } from './common/origens';

/** Configuração comum à aplicação real e aos testes de integração. */
export function configurar<T extends INestApplication>(app: T): T {
  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: origensPermitidas(), credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  return app;
}

async function bootstrap() {
  const app = configurar(await NestFactory.create<NestExpressApplication>(AppModule));
  const doc = new DocumentBuilder()
    .setTitle('SVAD API')
    .setDescription('Sistema de Validação e Alocação Docente sem Conflitos')
    .setVersion('0.4.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
  if (servirFrontEnd(app)) new Logger('Bootstrap').log(`Front-end servido a partir de ${process.env.WEB_DIST}`);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000));
}

if (require.main === module) void bootstrap();
