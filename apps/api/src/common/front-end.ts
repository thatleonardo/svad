import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Rotas que pertencem à API e ao WebSocket: nunca caem no index.html. */
const ROTAS_DO_SERVIDOR = /^\/(api|socket\.io)(\/|$)/;

/**
 * Implantação em serviço único (Macro Entrega 4): a própria API entrega o build do React.
 * Front e API ficam na mesma origem, então o cookie de renovação (SameSite=Strict) e o WebSocket
 * funcionam sem proxy nem CORS. Só é ativado quando WEB_DIST aponta para um build existente;
 * no Docker Compose e no desenvolvimento local o front continua no Nginx/Vite.
 */
export function servirFrontEnd(app: NestExpressApplication, pasta = process.env.WEB_DIST) {
  if (!pasta) return false;
  const raiz = resolve(pasta);
  const indice = join(raiz, 'index.html');
  if (!existsSync(indice)) {
    new Logger('FrontEnd').warn(`WEB_DIST=${pasta} não tem index.html; front-end não será servido.`);
    return false;
  }
  // arquivos com hash no nome (assets/) podem ficar em cache por um ano; o index.html, nunca
  app.useStaticAssets(raiz, {
    index: false,
    setHeaders: (res, caminho) =>
      res.setHeader('Cache-Control', /[\\/]assets[\\/]/.test(caminho) ? 'public, max-age=31536000, immutable' : 'no-cache'),
  });
  // SPA: qualquer outra rota GET que aceite HTML devolve o index.html (o React Router resolve no navegador)
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method) || ROTAS_DO_SERVIDOR.test(req.path) || !req.accepts('html')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indice);
  });
  return true;
}
