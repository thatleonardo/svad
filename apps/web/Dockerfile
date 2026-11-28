# Front-end do SVAD: build estático servido pelo Nginx, que também faz proxy para a API.
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared packages/shared
COPY apps/web/package.json apps/web/
# a web não usa Prisma: dispensa os scripts de instalação da raiz (o pacote compartilhado entra pelo alias do Vite)
RUN npm ci -w @svad/web --ignore-scripts
COPY apps/web apps/web
RUN npm run build -w @svad/web

FROM nginx:1.27-alpine
COPY apps/web/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
