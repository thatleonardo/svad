# SVAD — Sistema de Validação e Alocação Docente sem Conflitos

Plataforma web que valida **em tempo real** a alocação de professores em disciplinas e impede choques de horário entre cursos. Projeto acadêmico (Vibe Coding Project) desenvolvido com apoio de IA.

| Status | Fase |
|---|---|
| ✅ | Macro Entrega 1: Concepção, Planejamento e Engenharia de Requisitos |
| ✅ | Macro Entrega 2: Arquitetura, Modelagem e Prototipação |
| ⏳ | Macro Entrega 3 |
| ⏳ | Macro Entrega 4 |

## Stack

React 18 + TypeScript + Vite · NestJS 10 (Node 20) · PostgreSQL 16 + Prisma · Redis 7 + BullMQ · Socket.IO · Docker Compose · GitHub Actions

## Estrutura

```
apps/
  api/            API NestJS (monólito modular): src/modules/<módulo>, prisma/
  web/            SPA React: src/pages, src/components, src/lib
packages/
  shared/         tipos e regras compartilhados (StatusOferta, Horario...)
database/         schema.sql: esquema físico de referência (artefato 03)
docs/
  fase-1/         fontes em Markdown dos artefatos da Macro Entrega 1
  fase-2/         fontes dos artefatos da Macro Entrega 2 + prototipos/ (HTML navegável)
entregas/         PDFs entregues, com os nomes exigidos pelo enunciado
tools/            geração dos PDFs e das capturas do protótipo
.github/          CI e template de Pull Request
```

## Como rodar (desenvolvimento)

Pré-requisitos: Node.js 20 LTS, Docker Desktop.

```bash
cp apps/api/.env.example apps/api/.env
docker compose up -d          # PostgreSQL + Redis (aplica database/schema.sql na 1ª vez)
npm install
npm run dev                   # api em :3000 (Swagger em /api/docs) e web em :5173
```

> O esqueleto de código será completado na Macro Entrega 3. Hoje só a regra `Horario` (packages/shared) tem testes.

## Protótipo navegável

Abra `docs/fase-2/prototipos/index.html` no navegador.

## Gerar os PDFs das entregas

Pré-requisitos: Python 3.11+ e Microsoft Edge (ou Chrome).

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r tools/requirements.txt
.venv/Scripts/python tools/capturar_prototipos.py   # atualiza as imagens das telas
.venv/Scripts/python tools/build_pdfs.py            # gera entregas/fase-1 e entregas/fase-2
```

Os dados da capa (instituição, curso, disciplina, professor, cidade, equipe) ficam em `tools/config.json`.

## Padrões

Veja [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits, Pull Requests, estilo de código e uso de IA.

## Equipe

| Integrante | Matrícula |
|---|---|
| Bruna Suassuna Oliveira | 2515050010 |
| Leonardo de Aguiar Silva Ramalho | 2515050011 |

UNIFACISA · Campina Grande, 2026.
