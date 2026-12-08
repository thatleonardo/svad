# SVAD em imagem única (API + front-end), usada na hospedagem (Render, ver render.yaml).
# A API entrega o build do React na mesma origem: sem Nginx, sem CORS e com WebSocket direto.
# Para avaliação local com todos os serviços separados, use o docker-compose.yml.
FROM node:20-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
# o postinstall da raiz compila o pacote compartilhado e gera o cliente Prisma (DEF-09)
COPY packages/shared packages/shared
COPY apps/api/package.json apps/api/
COPY apps/api/prisma apps/api/prisma
COPY apps/web/package.json apps/web/
RUN npm ci
COPY apps/api apps/api
COPY apps/web apps/web
RUN npm run build -w @svad/api && npm run build -w @svad/web

FROM node:20-alpine
RUN apk add --no-cache openssl
ENV NODE_ENV=production \
    WEB_DIST=/app/apps/web/dist \
    PORT=10000
WORKDIR /app
COPY --from=build /app /app
WORKDIR /app/apps/api
EXPOSE 10000
# aplica as migrações, popula o banco vazio com o cenário de demonstração e sobe a API (que serve o front)
CMD ["sh", "-c", "npx prisma migrate deploy && npx ts-node --transpile-only prisma/seed.ts && node dist/main.js"]
