# Estrutura Técnica do Projeto

## 1. Visão geral do projeto

| Item | Valor |
|---|---|
| Organização | Monorepo com *npm workspaces*: aplicações, pacote compartilhado, banco, documentação e ferramentas no mesmo repositório |
| Branch principal | `main` (entregas) · `develop` (integração) |
| Licença | Uso acadêmico |

Optamos pelo **monorepo** porque front-end e back-end compartilham tipos e regras (`packages/shared`), a documentação evolui junto com o código e um único Pull Request pode alterar API, tela e documento de forma coerente. Para uma equipe de duas pessoas, um repositório só também simplifica o CI e a revisão.

## 2. Organização de pastas

```
svad/
├── apps/
│   ├── api/                      # back-end NestJS (monólito modular)
│   │   ├── prisma/schema.prisma  # modelo de dados (espelha database/schema.sql)
│   │   ├── src/
│   │   │   ├── main.ts           # bootstrap: prefixo /api/v1, Helmet, CORS, validação, Swagger
│   │   │   ├── app.module.ts     # registra os 12 módulos de domínio
│   │   │   ├── common/           # guards RBAC, filtros de erro, interceptors (mascarar CPF)
│   │   │   └── modules/          # auth, importacao, docentes, catalogo, semestres,
│   │   │                         # disponibilidade, alocacao, conflitos, sugestao-ia,
│   │   │                         # secretaria, auditoria, notificacoes
│   │   ├── test/                 # testes ponta a ponta da API (Supertest)
│   │   └── .env.example          # variáveis de ambiente (modelo)
│   └── web/                      # front-end React + Vite
│       └── src/
│           ├── main.tsx          # providers (React Query, Router)
│           ├── App.tsx           # rotas por perfil
│           ├── pages/            # telas (a partir dos protótipos)
│           ├── components/       # StatusBadge, modais, central de pendências...
│           └── lib/              # cliente da API e do WebSocket
├── packages/
│   └── shared/                   # StatusOferta, Papel, CodigoErro, objeto de valor Horario
├── database/schema.sql           # DDL de referência (artefato 03)
├── docs/
│   ├── fase-1/                   # fontes Markdown da Macro Entrega 1
│   ├── fase-2/                   # fontes da Macro Entrega 2 + imagens dos protótipos
│   └── ia/registro-de-prompts.md # diário de uso de IA
├── entregas/                     # PDFs entregues, com os nomes exigidos
├── tools/                        # geração dos PDFs da documentação
├── .github/                      # workflows/ci.yml e pull_request_template.md
├── docker-compose.yml            # PostgreSQL 16 + Redis 7 para desenvolvimento
├── package.json                  # workspaces e scripts globais (dev, build, test, lint)
├── tsconfig.base.json · eslint.config.mjs · .prettierrc · .editorconfig · .gitignore
├── README.md                     # visão geral, instalação e execução
└── CONTRIBUTING.md               # padrões de desenvolvimento
```

Cada módulo da API segue a mesma estrutura interna:

```
modules/alocacao/
├── alocacao.module.ts       # declara controller e providers; exporta só o service
├── alocacao.controller.ts   # rotas HTTP, validação de DTO, guards de papel
├── alocacao.service.ts      # regras de negócio (RN-xxx)
├── alocacao.repository.ts   # acesso ao banco via Prisma
├── dto/                     # objetos de entrada/saída validados (class-validator)
└── alocacao.service.spec.ts # testes unitários dos critérios BDD
```

## 3. Tecnologias e dependências

### 3.1 Ambiente

| Ferramenta | Versão | Uso |
|---|---|---|
| Node.js | 20 LTS | Execução de API, worker e build do front-end |
| npm (workspaces) | 10.x | Gerenciador de pacotes do monorepo |
| Docker + Docker Compose | 24+ | PostgreSQL e Redis locais, mesmos para toda a equipe |
| PostgreSQL | 16 | Banco de dados |
| Redis | 7 | Filas (BullMQ) e pub/sub de notificações |
| Git + GitHub | — | Versionamento, Pull Requests, Issues e Actions |
| VS Code | — | IDE recomendada (ESLint, Prettier, Prisma, Mermaid) |
| Python + Edge | 3.11+ | Somente para gerar os PDFs da documentação |

### 3.2 Dependências principais

| Pacote | Versão | Onde | Para quê |
|---|---|---|---|
| `@nestjs/core`, `@nestjs/common` | ^10.4 | api | Framework do back-end |
| `@nestjs/websockets`, `socket.io` | ^10.4 / ^4.8 | api | Notificações em tempo real |
| `@nestjs/bullmq`, `bullmq` | ^10.2 / ^5.25 | api | Jobs assíncronos (concorrência, importação, e-mail) |
| `@nestjs/jwt`, `argon2` | ^10.2 / ^0.41 | api | Autenticação e hash de senha |
| `@nestjs/swagger` | ^8.0 | api | Documentação OpenAPI |
| `prisma`, `@prisma/client` | ^5.22 | api | ORM e migrações |
| `class-validator`, `class-transformer` | ^0.14 / ^0.5 | api | Validação de entrada |
| `helmet` | ^8.0 | api | Cabeçalhos de segurança HTTP |
| `react`, `react-dom` | ^18.3 | web | Interface |
| `react-router-dom` | ^6.28 | web | Rotas por perfil |
| `@tanstack/react-query` | ^5.59 | web | Cache de dados e autosave |
| `socket.io-client` | ^4.8 | web | Notificações em tempo real |
| `tailwindcss` | ^3.4 | web | Estilos |
| `vite` | ^5.4 | web | Build e servidor de desenvolvimento |
| `jest`, `ts-jest`, `supertest` | ^29.7 / ^7.0 | api, shared | Testes unitários e de API |
| `vitest`, `@playwright/test` | ^2.1 / ^1.48 | web | Testes de componente e ponta a ponta |
| `eslint`, `typescript-eslint`, `prettier` | ^9 / ^8 / ^3 | raiz | Qualidade e formatação |
| `typescript` | ^5.6 | todos | Linguagem |

A lista completa está nos `package.json` de cada *workspace*. Na primeira instalação, o `package-lock.json` é gerado e versionado para fixar as versões exatas.

### 3.3 Variáveis de ambiente (`apps/api/.env.example`)

| Variável | Exemplo | Descrição |
|---|---|---|
| `DATABASE_URL` | `postgresql://svad:***@localhost:5432/svad` | Conexão com o PostgreSQL |
| `REDIS_URL` | `redis://localhost:6379` | Filas e pub/sub |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | `***`, `15m` | Token de acesso |
| `WEB_ORIGIN` | `http://localhost:5173` | Origem permitida no CORS |
| `SMTP_URL` | `smtp://...` | Envio de e-mails |

## 4. Como executar

```bash
cp apps/api/.env.example apps/api/.env
docker compose up -d        # PostgreSQL + Redis (aplica database/schema.sql na 1ª vez)
npm install
npm run dev                 # API :3000 (Swagger em /api/docs) · Web :5173
npm test                    # testes de todos os workspaces
```

## 5. Padrões de desenvolvimento

Detalhados em `CONTRIBUTING.md`. Resumo:

| Tema | Padrão adotado |
|---|---|
| Fluxo de branches | `main` ← `develop` ← `feature/PB-xx-descricao`; branches protegidas |
| Commits | Conventional Commits em português: `feat(alocacao): validar sobreposição de horário` |
| Pull Request | Template com Definition of Done; 1 aprovação; CI verde; autor explica o código gerado por IA |
| Estilo | TypeScript `strict`, sem `any`; ESLint + Prettier verificados no CI |
| Nomenclatura | Domínio em português (`Oferta`, `Alocacao`); termos técnicos em inglês (`controller`, `service`); arquivos em `kebab-case`; banco em `snake_case` |
| Arquitetura | Camadas `controller → service → repository`; módulos se comunicam por serviço exportado ou evento |
| API | REST `/api/v1`, recursos no plural, JSON `camelCase`, erros com `codigo` padronizado, Swagger |
| Testes | `*.spec.ts` ao lado do código; cada critério BDD vira teste; meta de 70% de cobertura nas regras de negócio |
| Segurança | Segredos só em `.env`/GitHub Secrets; CPFs fictícios em seeds e testes |
| Rastreabilidade | Commits, PRs e Issues citam `PB-xx` / `US-xx` / `RN-xxx` |

### 5.1 Integração contínua (GitHub Actions)

```mermaid
flowchart LR
  A[Push / Pull Request] --> B[Instalar dependências]
  B --> C[ESLint]
  C --> D[Testes<br/>Jest + Vitest]
  D --> E[Build<br/>api + web]
  E --> F{Tudo verde?}
  F -- sim --> G[PR liberado para merge]
  F -- não --> H[PR bloqueado]
```

O pipeline sobe PostgreSQL e Redis como serviços, para que os testes de integração rodem contra um banco real.

### 5.2 Exemplo de regra já implementada

O objeto de valor `Horario` (`packages/shared/src/horario.ts`) concentra a regra de sobreposição usada pela Engine de Conflitos, pela checagem de disponibilidade e pelo Motor de Sugestão, e já tem testes (`horario.spec.ts`):

```ts
/** Dois intervalos se sobrepõem quando um começa antes de o outro terminar (mesmo dia). */
sobrepoe(outro: Horario): boolean {
  return this.diaSemana === outro.diaSemana
    && this.inicioMin < outro.fimMin
    && this.fimMin > outro.inicioMin;
}
```

## 6. Aplicação da Inteligência Artificial neste artefato

A IA (Claude Code) gerou o esqueleto do repositório (pastas, `package.json`, configurações de lint, CI, Docker Compose, módulos NestJS vazios, esquema Prisma) e o objeto `Horario` com testes. Avaliação crítica:

| Sugestão da IA | Avaliação | Decisão |
|---|---|---|
| Repositórios separados para front-end e back-end | Mais isolamento, mas duplica tipos e CI e dificulta mudanças coordenadas (manutenibilidade) | **Rejeitada**: monorepo com `packages/shared` |
| Ferramenta de monorepo (Nx/Turborepo) | Útil em projetos grandes; aqui é complexidade a mais | **Rejeitada**: *npm workspaces* bastam |
| `npm ci` no CI desde o primeiro dia | Correto, mas falha enquanto o `package-lock.json` não existir | **Ajustada**: `npm install` até o lock ser versionado |
