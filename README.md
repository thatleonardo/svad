# SVAD — Sistema de Validação e Alocação Docente sem Conflitos

Plataforma web que valida **em tempo real** a alocação de professores em disciplinas e impede choques de horário entre cursos. Coordenadores montam a grade, professores declaram disponibilidade, a Secretaria consulta as ofertas homologadas (com auditoria) e a Gestão acompanha o semestre. Quando há conflito, um motor de sugestão indica horários alternativos viáveis.

Projeto acadêmico (UNIFACISA, 2026) desenvolvido com apoio de IA. Veja [Registro de Utilização da IA](Registro_de_Utilização_da_IA.pdf).

| Macro entrega | Situação |
|---|---|
| 1 · Concepção e requisitos | ✅ [`entregas/fase-1`](entregas/fase-1) |
| 2 · Arquitetura, modelagem e protótipos | ✅ [`entregas/fase-2`](entregas/fase-2) |
| 3 · Desenvolvimento, integração e qualidade | ✅ código, [`TestCasePlan.md`](TestCasePlan.md), [Registro de IA](entregas/fase-3/Registro_de_Utilização_da_IA.pdf) |
| 4 · Implantação e apresentação | ⏳ |

---

## Instalação e execução

### Opção 1: Docker (recomendado)

Pré-requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/). No Windows, ele exige o WSL 2 (`wsl --install` num terminal de administrador e reinício).

```bash
git clone https://github.com/thatleonardo/svad.git
cd svad
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Aplicação web | http://localhost:8080 |
| API + documentação Swagger | http://localhost:3000/api/docs |
| Saúde da API | http://localhost:3000/api/v1/saude |

Na primeira subida a API aplica as migrações e cria o **cenário de demonstração** (dados fictícios). O ambiente sobe 5 contêineres: `db` (PostgreSQL 16), `redis`, `api`, `worker` (verificação assíncrona de concorrência) e `web` (Nginx).

### Contas de demonstração

Senha de todas: **`svad123`** (dados fictícios).

| Perfil | E-mail | O que testar |
|---|---|---|
| Coordenação (Eng. de Software) | `marina.souza@svad.edu.br` | Grade, alocação, conflito com sugestões da IA, unificação, homologação, docentes por CPF |
| Coordenação (Ciência da Computação) | `joao.ferreira@svad.edu.br` | O outro lado do conflito com Eng. de Software |
| Professor(a) | `ana.lima@svad.edu.br` | Disponibilidade, agenda, notificações de conflito |
| Secretaria Acadêmica | `carlos.mendes@svad.edu.br` | Ofertas homologadas, exportação, apontamento, inativação |
| Gestão Acadêmica | `helena.prado@svad.edu.br` | Dashboard, prazos, auditoria, importação |

**Roteiro rápido:** entre como Marina → *Conflitos* → abra o conflito da Ana Lima → aplique uma sugestão da IA. Depois entre como Ana e veja a notificação e a agenda.

### Opção 2: desenvolvimento local (sem Docker)

Pré-requisitos: Node.js 20+ e um PostgreSQL 16 acessível (o Redis é opcional: sem ele, a fila roda no próprio processo da API).

```bash
npm install                                    # instala e gera o cliente Prisma
cp apps/api/.env.example apps/api/.env         # ajuste DATABASE_URL; deixe REDIS_URL vazio se não houver Redis
npm run db:migrate && npm run db:seed
npm run dev:api                                # API em http://localhost:3000
npm run dev:web                                # web em http://localhost:5173 (proxy para a API)
```

## Configuração

Variáveis da API (`apps/api/.env`; no Docker estão no `docker-compose.yml`):

| Variável | Exemplo | Descrição |
|---|---|---|
| `DATABASE_URL` | `postgresql://svad:svad_dev@localhost:5432/svad` | Conexão com o PostgreSQL |
| `REDIS_URL` | `redis://localhost:6379` | Fila BullMQ e pub/sub. Vazio = tudo no próprio processo |
| `JWT_SECRET` | *(segredo longo)* | Assinatura dos tokens. **Troque em produção** |
| `JWT_EXPIRES_IN` / `REFRESH_EXPIRES_IN` | `15m` / `7d` | Validade dos tokens |
| `WEB_ORIGIN` | `http://localhost:5173` | Origem permitida no CORS e no WebSocket |
| `PORT` | `3000` | Porta da API |

## Testes

```bash
npm run lint          # ESLint
npm test              # unitários (shared + API) e componentes (web)
npm run test:int      # integração da API (precisa de PostgreSQL; use DATABASE_URL de um banco de teste)
```

O plano, os casos de teste, os resultados e os defeitos encontrados estão em [`TestCasePlan.md`](TestCasePlan.md). As saídas das execuções estão em [`docs/testes/evidencias`](docs/testes/evidencias). O GitHub Actions roda tudo a cada push, inclusive um teste de fumaça com o `docker compose` completo.

## Arquitetura (resumo)

Monólito modular em TypeScript (Documento de Arquitetura, Macro Entrega 2):

```
apps/
  api/        NestJS 10 + Prisma: 12 módulos de domínio, WebSocket, worker (BullMQ)
  web/        React 18 + Vite + Tailwind + TanStack Query
packages/
  shared/     tipos e regras compartilhados (StatusOferta, Horario…)
database/     schema.sql de referência (Macro Entrega 2)
docs/         fontes dos documentos, testes e registro de IA
entregas/     PDFs entregues em cada macro entrega
tools/        geração dos PDFs da documentação
```

Fluxo crítico: a alocação abre uma transação, **bloqueia o docente** (`SELECT … FOR UPDATE`), procura sobreposição de horários e decide:
- recusa o choque com oferta homologada;
- pede confirmação de unificação no mesmo curso e disciplina;
- nos demais casos, registra o conflito.

Uma verificação assíncrona (worker) reconfere o resultado 2 s depois.

## Manutenção

| Tarefa | Como |
|---|---|
| Nova migração do banco | Altere `apps/api/prisma/schema.prisma` e rode `npx -w @svad/api prisma migrate dev --name descricao` |
| Recriar o banco de demonstração | `docker compose down -v && docker compose up --build` (ou `npx -w @svad/api prisma migrate reset`) |
| Ver logs | `docker compose logs -f api worker` |
| Atualizar dependências | `npm outdated` e `npm update`; rode `npm test` e `npm run test:int` |
| Regerar os PDFs da documentação | `python -m venv .venv && .venv/Scripts/python -m pip install -r tools/requirements.txt && .venv/Scripts/python tools/build_pdfs.py` |

Padrões de código, branches e commits: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Equipe

| Integrante | Matrícula |
|---|---|
| Bruna Suassuna Oliveira | 2515050010 |
| Leonardo de Aguiar Silva Ramalho | 2515050011 |

UNIFACISA · Campina Grande, 2026.
