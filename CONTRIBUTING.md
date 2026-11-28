# Padrões de desenvolvimento do SVAD

## Branches (Git Flow simplificado)

| Branch | Uso |
|---|---|
| `main` | Versão entregue/estável. Só recebe merge de `develop` ao fim de cada macroentrega (com *tag* `v1.0`, `v2.0`...) |
| `develop` | Integração contínua do trabalho da equipe |
| `feature/PB-xx-descricao-curta` | Uma funcionalidade do backlog (ex.: `feature/PB-03-engine-conflitos`) |
| `fix/descricao-curta` | Correção de defeito |
| `docs/descricao-curta` | Documentação |

`main` e `develop` são protegidas: só mudam via Pull Request com 1 aprovação e CI verde.

## Commits (Conventional Commits)

```
<tipo>(<escopo>): <descrição no imperativo, em português>

feat(alocacao): validar sobreposição de horário ao criar alocação
fix(docentes): rejeitar CPF com dígitos verificadores inválidos
docs(fase-2): adicionar diagrama de sequência da devolução
test(conflitos): cobrir alocação concorrente do mesmo docente
```

Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`. Escopo = módulo ou pasta.

## Pull Requests

- Título no formato de commit; descrição com o item do backlog (`PB-xx`) e a história (`US-xx`).
- Checklist do template (Definition of Done) preenchido.
- Revisor diferente do autor. Quem abre o PR precisa saber explicar todo o código, inclusive o gerado por IA.

## Código

| Tema | Padrão |
|---|---|
| Linguagem | TypeScript `strict`; proibido `any` |
| Formatação | Prettier (aspas simples, 110 colunas) + ESLint, verificados no CI |
| Nomes de domínio | Em português, como no modelo: `Oferta`, `Alocacao`, `Docente`, `ConflitoEngine` |
| Nomes técnicos | Em inglês, como no framework: `controller`, `service`, `repository`, `dto`, `module` |
| Arquivos | `kebab-case`: `alocacao.service.ts`, `status-badge.tsx` |
| Classes / componentes | `PascalCase`; funções e variáveis `camelCase`; constantes `UPPER_SNAKE_CASE` |
| Banco | `snake_case`, tabelas no singular; mapeado no Prisma com `@@map`/`@map` |
| Camadas (API) | `controller` (HTTP) → `service` (regras) → `repository` (Prisma). Controller não acessa o Prisma diretamente |
| Entre módulos | Só pelo serviço exportado do módulo, ou por evento de domínio; nunca pelas tabelas de outro módulo |
| Erros de negócio | Exceção com `codigo` (ver `CodigoErro` em `packages/shared`) |
| Testes | `*.spec.ts` ao lado do arquivo; cada critério BDD vira ao menos um teste |
| Segredos | Só em `.env` (fora do Git) e GitHub Secrets |
| Dados pessoais | Seeds e testes apenas com CPFs fictícios |

## API

- REST com prefixo `/api/v1`, recursos no plural em português (`/ofertas`, `/docentes`).
- JSON em `camelCase`; datas em ISO 8601; horários `HH:MM`.
- Erro: `{ "codigo": "CONFLITO_HOMOLOGADO", "mensagem": "...", "detalhes": {} }`.
- Contrato documentado automaticamente no Swagger (`/api/docs`).

## Uso de IA

Seguir o Plano de Utilização de IA (`docs/fase-1/05-Plano_de_Utilizacao_de_IA.md`): revisão humana obrigatória, nunca colar dados pessoais reais em ferramentas de IA, e registrar no PR quando um trecho relevante foi gerado por IA.
