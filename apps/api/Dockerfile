# API e worker do SVAD (mesma imagem; o worker muda só o comando).
FROM node:20-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
# o postinstall da raiz compila o pacote compartilhado e gera o cliente Prisma: os dois precisam existir antes do npm ci
COPY packages/shared packages/shared
COPY apps/api/package.json apps/api/
COPY apps/api/prisma apps/api/prisma
RUN npm ci -w @svad/shared -w @svad/api
COPY apps/api apps/api
RUN npm run build -w @svad/api

FROM node:20-alpine
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app
WORKDIR /app/apps/api
EXPOSE 3000
# aplica as migrações, popula o banco vazio com o cenário de demonstração e sobe a API
CMD ["sh", "-c", "npx prisma migrate deploy && npx ts-node --transpile-only prisma/seed.ts && node dist/main.js"]
