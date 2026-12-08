# Plano e Casos de Teste — SVAD

**Projeto:** SVAD — Sistema de Validação e Alocação Docente sem Conflitos
**Macro Entrega 3:** Desenvolvimento, Integração e Garantia da Qualidade
**Macro Entrega 4:** verificação da aplicação implantada (seção 10)
**Equipe:** Bruna Suassuna Oliveira (2515050010) · Leonardo de Aguiar Silva Ramalho (2515050011) — UNIFACISA, 2026
**Última execução:** 08/12/2026 (implantação); 28/11/2026 (suítes da Macro Entrega 3)

---

## 1. Objetivo e escopo

Verificar que o MVP do SVAD atende às regras de negócio (RN), aos requisitos funcionais (RF) e aos requisitos não funcionais (RNF) definidos na Macro Entrega 1, de acordo com a arquitetura da Macro Entrega 2.

| Dentro do escopo | Fora do escopo (próxima entrega) |
|---|---|
| Regras de alocação, conflitos, unificação, estados e homologação | Teste de carga com 200 usuários simultâneos (RNF-011) |
| Autenticação, RBAC e escopo do coordenador | Testes ponta a ponta automatizados no navegador (Playwright) |
| Docentes por CPF, disponibilidade, solicitações e agenda | Compatibilidade em vários navegadores (RNF-009) |
| Secretaria (log, exportação, apontamentos, inativação) e Gestão | Disponibilidade em produção (RNF-010) |
| Motor de sugestão da IA e verificação de concorrência | |
| Desempenho da validação de conflito (RNF-001) | |

## 2. Estratégia

| Nível | O que cobre | Ferramenta | Onde |
|---|---|---|---|
| **Unitário** | Regras puras: agrupamento de conflitos, motor da IA, máquina de estados, CPF, janelas de disponibilidade, leitura de planilhas | Jest + ts-jest | `apps/api/src/**/*.spec.ts`, `packages/shared/src/*.spec.ts` |
| **Integração** | API completa (HTTP → regras → PostgreSQL real), incluindo transações, bloqueio por docente, triggers de auditoria e RBAC | Jest + Supertest + PostgreSQL 16 | `apps/api/test/*.int-spec.ts` |
| **Componentes (front)** | Acessibilidade dos status, formatação, tela de login | Vitest + Testing Library | `apps/web/src/**/*.test.ts(x)` |
| **Manual exploratório** | Fluxos completos no navegador, layout e usabilidade | Navegador | Capturas em `docs/testes/evidencias/telas/` |
| **Fumaça em contêineres** | `docker compose up` completo: saúde, login, grade, front e worker | GitHub Actions | Job `docker` em `.github/workflows/ci.yml` |
| **Estático** | Lint e tipos | ESLint + typescript-eslint, `tsc --noEmit` | CI |

**Dados de teste:** o seed (`apps/api/prisma/seed.ts`) cria um cenário **fictício** (5 cursos, 18 ofertas, 9 docentes, 1 conflito aberto, 1 solicitação pendente). Antes de cada suíte de integração, o banco `svad_test` é zerado com `TRUNCATE` e repovoado. Nenhum dado pessoal real é usado (RNF-006).

**Critério de entrada:** código compila, lint sem erros, migrações aplicadas no banco de teste.
**Critério de saída (aprovação):** 100% dos casos automatizados passando; nenhum defeito de severidade Alta em aberto; p95 da validação de conflito ≤ 1,5 s; cobertura ≥ 70% nas regras de negócio.

### 2.1 Como executar

```bash
npm install
npm run lint                     # estático
npm test                         # unitários (shared, api) + componentes (web)
docker compose up -d db          # PostgreSQL para a integração
DATABASE_URL=postgresql://svad:svad_dev@localhost:5432/svad_test npm run db:migrate
DATABASE_URL=postgresql://svad:svad_dev@localhost:5432/svad_test npm run test:int
```

No GitHub Actions, todos os níveis rodam a cada push e Pull Request. O job `docker` ainda sobe o ambiente completo e faz o teste de fumaça.

## 3. Rastreabilidade

| Requisito / regra | História | Casos de teste |
|---|---|---|
| RF-024, RNF-004, RNF-005 (autenticação, RBAC) | todas | CT-01, CT-02, CT-W03 |
| RF-002, RF-007, RN-008, RN-009 (CPF, vínculo) | US-01 | CT-03, CT-04, CT-U01, CT-M10 |
| RNF-006 (CPF mascarado / LGPD) | US-01 | CT-03, CT-U01 |
| RF-003, RN-011 (alocação, autosave) | US-02, US-03 | CT-05, CT-M01 |
| RN-002, RN-012 (choque entre cursos, notificação) | US-02 | CT-06, CT-07, CT-U03 |
| RN-003, RF-005 (unificação) | US-02 | CT-08, CT-U03, CT-M02, CT-M03 |
| RN-015 (fora da disponibilidade) | US-02 | CT-09, CT-U04 |
| RN-001, RN-006, RN-014, RF-006 (estados, homologação) | US-09 | CT-05, CT-10, CT-U02 |
| RN-004, PB-15 (concorrência) | US-02 | CT-11 |
| RF-019 (sugestão da IA) | US-07 | CT-12, CT-U05, CT-M01 |
| RN-007, RF-011, RF-012, RF-022 (log, exportação) | US-10 | CT-13, CT-M07 |
| RN-013, RF-013 (devolução) | US-05 | CT-14, CT-M07 |
| RN-010, RF-014 (inativação) | US-06 | CT-15, CT-M08 |
| RF-015, RF-017, RF-018 (dashboard, auditoria) | US-11, US-13 | CT-16, CT-M05, CT-M08 |
| RF-023, RN-006 (reabertura por chamado) | US-09 | CT-20, CT-M06 |
| RF-008, RF-009, RF-010, RF-021, RN-005 (professor) | US-04, US-08 | CT-17, CT-U04, CT-M04, CT-M09 |
| RF-001 (importação) | US-12 | CT-18, CT-U06 |
| RNF-001 (desempenho ≤ 1,5 s) | — | CT-19 |
| RNF-002 (status com cor + ícone + texto) | — | CT-W01 |
| RNF-005 (HTTPS, cookie seguro), RNF-010 (aplicação disponível) | — | CT-I01 a CT-I07 |
| RNF-011 (200 usuários simultâneos), RNF-001 sob carga | — | CT-C01 |
| RNF-013 (tempo real no ambiente implantado) | — | CT-I07 |

## 4. Casos de teste de integração (API + banco real)

Arquivos: `apps/api/test/acesso-docentes.int-spec.ts`, `alocacao.int-spec.ts`, `secretaria-gestao.int-spec.ts`.

| ID | Cenário | Pré-condição | Passos | Resultado esperado | Critério de validação | Status |
|---|---|---|---|---|---|---|
| CT-01 | Login e sessão | Seed carregado | 1. POST /auth/login com senha correta. 2. Com senha errada. 3. GET /cursos sem token | 1. 200 + token + cookie de refresh HttpOnly. 2. 401 `CREDENCIAIS_INVALIDAS`. 3. 401 | Códigos HTTP e cookie `HttpOnly` | ✅ Passou |
| CT-02 | RBAC e escopo | Seed | Professor consulta ofertas; coordenadora de ESW consulta curso CCO | 403 `ACESSO_NEGADO` e 403 `FORA_DO_ESCOPO` | Nenhum dado de outro perfil/curso é devolvido | ✅ Passou |
| CT-03 | Cadastro por CPF | Seed | 1. Cadastrar CPF novo. 2. CPF inválido. 3. CPF já existente por outro coordenador. 4. Secretaria lista docentes | 1. 201, código `DOC-nnnnnn`, CPF mascarado. 2. Recusado. 3. 409 `CPF_JA_CADASTRADO`, **CPF mascarado no erro**, nenhum registro novo. 4. CPF completo | Contagem de docentes inalterada; máscara `***.xxx.xxx-**` (regressão DEF-01) | ✅ Passou |
| CT-04 | Vínculo rápido | CT-03 | POST /docentes/:id/vinculos | 201; docente passa a ter os dois cursos | Lista de cursos do docente | ✅ Passou |
| CT-05 | Alocação sem choque | Seed | Alocar Ana na quinta 20:50 em ESW106; homologar | Status `RASCUNHO`, sem conflito; depois `HOMOLOGADO` | Status no banco | ✅ Passou |
| CT-06 | Choque entre cursos | Seed | João aloca Ana quarta 19:00 em CCO103; Marina aloca Ana no mesmo horário em ESW106 | 200; as duas ofertas `EM_CONFLITO`; `conflitoId` na resposta; notificações para João e Ana | Status das duas ofertas + notificações gravadas | ✅ Passou |
| CT-07 | Choque com oferta homologada | Seed (Rafael segunda 19:00 homologado) | Alocar Rafael segunda 19:00 em ESW104 | 409 `CONFLITO_HOMOLOGADO`, mensagem orienta chamado; nada é gravado | Aula continua sem docente | ✅ Passou |
| CT-08 | Unificação de turmas | Seed (Algoritmos A terça 19:00) | 1. Mover Algoritmos B para terça 19:00. 2. Confirmar | 1. 409 `UNIFICACAO_NECESSARIA` com a turma A. 2. 201; as duas aulas com a mesma `unificacao_id` e autor registrado | `unificacao_turma.confirmada_por` preenchido | ✅ Passou |
| CT-09 | Fora da disponibilidade | Paula não declarou segunda | 1. Alocar segunda 19:00. 2. Confirmar | 1. 409 `FORA_DISPONIBILIDADE` com as janelas declaradas. 2. 200 e `foraDisponibilidade = true` | Flag na aula correta | ✅ Passou |
| CT-10 | Homologação bloqueada / travamento | Seed | 1. Homologar oferta em conflito. 2. Editar oferta homologada | 1. 422 `HOMOLOGACAO_BLOQUEADA`. 2. 409 `OFERTA_HOMOLOGADA` | Status não muda | ✅ Passou |
| CT-11 | Concorrência simultânea | Seed | Dois coordenadores gravam **em paralelo** o mesmo docente no mesmo horário | Ambas 200; **exatamente 1** conflito aberto com as 2 aulas | Bloqueio `FOR UPDATE` serializa e a 2ª gravação detecta o choque | ✅ Passou |
| CT-12 | Sugestões da IA | Conflito aberto do seed | 1. GET sugestões. 2. Aplicar a 1ª. 3. Professor pede sugestões | 1. 2 a 3 candidatos. 2. Conflito `RESOLVIDO`, `indice_aceito = 0`. 3. 403 | Conflito fechado e aceite registrado | ✅ Passou |
| CT-13 | Log e exportação da Secretaria | Seed | Consultar ESW, exportar CSV e XLSX, tentar `UPDATE`/`DELETE` nas tabelas de auditoria | 3 registros de log; CSV e XLSX são **arquivos**; `UPDATE`/`DELETE` falham com "somente-inclusão" | Content-Type dos arquivos (regressão DEF-03) e erro do trigger | ✅ Passou |
| CT-14 | Devolução por divergência | Seed | Secretaria aponta divergência em ESW102 homologada | Oferta volta a `RASCUNHO`; histórico HOMOLOGADO→RASCUNHO; devolução no dashboard da Gestão | Histórico e dashboard | ✅ Passou |
| CT-15 | Inativação | Seed | 1. Coordenadora tenta inativar. 2. Secretaria inativa Bruno. 3. Coordenadora tenta alocar Bruno | 1. 403. 2. 200 e a aula de IHC fica sem docente. 3. `DOCENTE_INATIVO` | Aula liberada e alocação recusada | ✅ Passou |
| CT-16 | Dashboard e auditoria | Seed | Gestão abre o dashboard e as 3 abas de auditoria sem filtro | Cursos ordenados por Não Iniciado → Rascunho; as 3 rotas respondem 200 | Ordenação e status HTTP (regressão DEF-04) | ✅ Passou |
| CT-17a | Disponibilidade no prazo | Prazo aberto | Professora salva 2 horários contíguos de sábado e consulta a agenda | Janelas mescladas (08:00–11:30); agenda mostra a aula em conflito | Corpo da resposta | ✅ Passou |
| CT-17b | Solicitação fora do prazo | Prazo encerrado | 1. Salvar disponibilidade. 2. Solicitar inclusão. 3. Coordenadora aprova | 1. `PRAZO_ENCERRADO`. 2. 201. 3. A janela passa a existir | Disponibilidade após aprovação | ✅ Passou |
| CT-18 | Importação inicial | Seed | Importar CSV com 1 linha válida e 1 inválida; reimportar | 1 oferta nova (`NAO_INICIADO`, 2 aulas vazias), 1 linha rejeitada com motivo; reimportação não duplica | `ofertasCriadas` = 1 e depois 0 | ✅ Passou |
| CT-20 | Reabertura por chamado | Seed (ESW102 homologada) | 1. Coordenadora tenta reabrir. 2. Gestão com chamado curto demais. 3. Gestão com chamado válido. 4. Reabrir de novo | 1. 403. 2. 400. 3. 201, oferta `RASCUNHO`, histórico HOMOLOGADO→RASCUNHO com o número do chamado. 4. 422 | Status e `historico_status.numero_chamado` | ✅ Passou |
| CT-19 | Desempenho (RNF-001) | Seed | 20 gravações seguidas de alocação com validação | p95 < 1.500 ms | **p95 medido: 24 ms** (máx. 29 ms) | ✅ Passou |

## 5. Casos de teste unitários

| ID | Unidade | Cenários verificados | Status |
|---|---|---|---|
| CT-U01 | CPF e máscara (`cpf.ts`, interceptor) | Dígitos verificadores, CPF repetido, formatação, máscara recursiva, Secretaria vê completo, arquivo exportado não é alterado (regressão DEF-03) | ✅ 4/4 |
| CT-U02 | Máquina de estados (`status-oferta.ts`) | Não Iniciado, Rascunho parcial, Em Conflito, 5 motivos de bloqueio da homologação (RN-014) | ✅ 4/4 |
| CT-U03 | Agrupamento de conflitos | Sem choque, choque simples, N cursos transitivo (RN-012), unificadas não conflitam (RN-003), unificadas × terceira aula, dias diferentes | ✅ 6/6 |
| CT-U04 | Janelas de disponibilidade | Mesclar contíguas, não mesclar distantes, subtrair do meio, outro dia, aula cabe/não cabe (RN-015) | ✅ 5/5 |
| CT-U05 | Motor de sugestão da IA | ≤ 3 sugestões ordenadas, **nunca gera novo choque** (docente e turma), dentro da disponibilidade, mantém duração, sem sobreposição entre sugestões, motivo explicado, lista vazia sem horário viável, recalibração dos pesos | ✅ 9/9 |
| CT-U06 | Leitor de planilhas | CSV com `;`, normalização de códigos, linhas inválidas com motivo, XLSX, colunas ausentes, formato não suportado | ✅ 4/4 |
| CT-U07 | `Horario` (pacote compartilhado) | Sobreposição, aulas encostadas, dias diferentes, contido na janela, intervalo invertido | ✅ 5/5 |
| CT-W01 | `StatusBadge` (front) | Os 4 status exibem texto + ícone com `aria-hidden` (RNF-002) | ✅ 4/4 |
| CT-W02 | Formatação (front) | Minutos, duração dos horários usuais, descrição do horário, iniciais, datas puras × instantes no fuso local (regressão DEF-12) | ✅ 5/5 |
| CT-W03 | Tela de login (front) | Mensagem de credenciais inválidas exibida com `role="alert"` | ✅ 1/1 |

## 6. Testes manuais exploratórios (navegador)

Executados em 28/11/2026 com a API e o front locais e os dados do seed. Cobrem todas as telas dos quatro perfis. As capturas estão em `docs/testes/evidencias/telas/`.

| ID | Roteiro | Resultado | Evidência |
|---|---|---|---|
| CT-M01 | Coordenadora entra, vê a grade com indicadores por status e a central de pendências; abre um conflito e vê as sugestões da IA | Conforme o esperado após a correção do DEF-05 | `CT-M01-grade-coordenador.jpg`, `DEF-05-depois-…jpg` |
| CT-M02 | Muda Algoritmos B para o mesmo horário da turma A (horário e depois dia) | Modal "As turmas estarão juntas nessa aula?" com as turmas | `CT-M02-modal-unificacao.jpg` |
| CT-M03 | Confirma a unificação | Aula marcada "turmas unificadas", oferta pronta para homologar | `CT-M03-turmas-unificadas.jpg` |
| CT-M04 | Professora abre a disponibilidade | Matriz com disponíveis, aulas já alocadas por curso e prazo | `CT-M04-disponibilidade-professor.jpg` |
| CT-M05 | Gestão abre o dashboard | Indicadores, prazo e cursos priorizados com barra por status | `CT-M05-dashboard-gestao.jpg` |
| CT-M06 | Gestão abre o curso pelo dashboard e reabre Banco de Dados I com o chamado CH-2027-0042 | Oferta volta a Rascunho; a auditoria mostra a transição com o chamado | `CT-M06-reabertura-gestao.jpg`, `DEF-10-antes-…jpg` |
| CT-M07 | Secretaria consulta Sistemas de Informação e aponta divergência em Banco de Dados B | Aviso de acesso registrado; a oferta sai da lista; confirmação exibida | `DEF-11-depois-secretaria.jpg`, `CT-M07-apontamento-secretaria.jpg` |
| CT-M08 | Secretaria inativa Bruno Alves; Gestão confere semestre, importação e as 3 abas da auditoria | Docente "Inativo desde" a data local; telas da Gestão sem erros | `DEF-12-antes-data-inativacao-utc.png` |
| CT-M09 | Coordenadora abre as solicitações fora do prazo | Pedido do Bruno com horários a incluir e remover, Aprovar/Recusar | `CT-M09-solicitacoes.jpg` |
| CT-M10 | Coordenadora busca CPF já cadastrado (Tiago, de CCO) e vincula a Eng. de Software | "Docente já cadastrado", CPF mascarado, vínculo concluído | `CT-M10-vinculo-rapido-cpf.jpg` |

## 7. Resultados da execução (28/11/2026)

| Suíte | Casos | Resultado | Evidência |
|---|---|---|---|
| Unitários — pacote compartilhado | 5 | ✅ 5 passaram | `docs/testes/evidencias/00-shared.txt` |
| Unitários — API | 32 | ✅ 32 passaram | `01-unitarios-api.txt` |
| Integração — API + PostgreSQL | 24 | ✅ 24 passaram (estável em execuções repetidas após DEF-07/DEF-08) | `02-integracao-api.txt` |
| Componentes — web | 10 | ✅ 10 passaram | `03-web.txt` |
| Lint | — | ✅ 0 problemas | `04-lint.txt` |
| Fumaça em contêineres (CI) | 5 verificações | ✅ `docker compose` com db, redis, api, worker e web saudáveis; saúde `{"status":"ok"}`, login, grade (7 ofertas), front e worker | Job `docker` do GitHub Actions |
| **Total automatizado** | **71** | **✅ 71 passaram** | |

**Cobertura (integração, API):** 83% das instruções e 84% das linhas. **Regras de negócio puras (unitários):** 96–100% (`status-oferta.ts`, `janelas.ts`, `cpf.ts`, `agrupamento.ts`, `motor.ts`).
**RNF-001:** p95 de 24 ms para a validação de conflito, contra o limite de 1.500 ms.

## 8. Registro de defeitos

Todos os defeitos foram encontrados durante o desenvolvimento desta entrega e já estão corrigidos. Cada correção tem commit próprio, quando aplicável, e teste de regressão.

| ID | Sev. | Tipo | Descrição | Como foi encontrado | Correção | Commit | Regressão |
|---|---|---|---|---|---|---|---|
| DEF-01 | Alta | Segurança / LGPD | No erro "Docente já cadastrado", o CPF voltava **completo** para o coordenador: o interceptor de máscara não age sobre exceções | Teste manual do cadastro por CPF (US-01) | O filtro global de erros aplica a mesma máscara | `7366535` | CT-03 |
| DEF-02 | Média | Usabilidade | Quando um conflito mudava de composição, a engine fechava o conflito e abria outro: notificações repetidas e pendências com cursos duplicados ("ESW × CCO × ESW × ESW") | Roteiro manual da R2 (passos 2, 3 e 9) | A reconciliação atualiza o conflito existente; cursos sem repetição | corrigido antes do commit em `047928d` | CT-06, CT-U03 |
| DEF-03 | Alta | Funcional | A exportação CSV/XLSX devolvia JSON do objeto `StreamableFile` em vez do arquivo | Roteiro manual da R3 (passo 2) | O interceptor ignora arquivos | `603c69c` | CT-13, CT-U01 |
| DEF-04 | Média | Funcional | `GET /gestao/auditoria/acessos` sem `?dias` devolvia 400: `ParseIntPipe({ optional })` não trata parâmetro ausente | Roteiro manual da R3 (passo 10) | Conversão própria com padrão de 30 dias | `cbb7274` | CT-16 |
| DEF-05 | Baixa | Interface | Em telas de 1024 px, o painel de sugestões da IA transbordava para a direita (itens de grid sem `min-width: 0`) | Inspeção visual no navegador | `min-w-0` nos cartões e 2 colunas só a partir de `xl` | corrigido antes do commit em `93d1542` | CT-M01 |
| DEF-06 | Alta | Confiabilidade | A API **não encerrava** (SIGTERM do Docker, `app.close()`): com o Redis indisponível, o `quit()` do ioredis esperava a reconexão para sempre. O Prisma carrega o `.env`, que ligava o `REDIS_URL` | Testes de integração que não terminavam; bisseção por módulo e instrumentação dos hooks | `fecharRedis()` desconecta se a conexão não está pronta e limita a espera a 2 s | `893b64e` | Encerramento das suítes de integração |
| DEF-07 | Baixa | Interface / teste | A ordem das aulas da oferta era instável (empate em `criadoEm`): "Aula 1/Aula 2" podia trocar entre recarregamentos, e o CT-09 falhava de forma intermitente | Execução repetida da suíte | Ordenação por `criadoEm` + `id` | `fedf7c3` | CT-09 |
| DEF-08 | Média | Confiabilidade | Uma verificação assíncrona agendada continuava rodando depois do encerramento e segurava lock no banco: *deadlock* (40P01) com o reset entre suítes | Execução repetida da suíte | Timers cancelados e execuções aguardadas no `onModuleDestroy` | `a10c1fc` | 5 execuções seguidas estáveis |
| DEF-09 | Alta | Implantação | O build das imagens Docker falhava: o `postinstall` da raiz rodava antes de o código ser copiado, e a imagem da API não recebia o `tsconfig.base.json` (decorators) | Job `docker` do CI no GitHub | Ordem de cópia corrigida; web instala sem scripts; `tsconfig.base.json` na imagem | PR #1 (`b3de7fb`, `921ab54`) | Job `docker`: 5 contêineres saudáveis, saúde, login, grade e worker |
| DEF-10 | Baixa | Interface | Na auditoria, o número do chamado aparecia duas vezes no motivo da reabertura | Teste manual CT-M06 | Exibe o chamado à parte só se não estiver no motivo | `2172dd8` | CT-M06 |
| DEF-11 | Baixa | Interface | Na Secretaria e nas Solicitações: aviso de acesso quebrado em colunas, matrícula/CPF e horários quebrando no hífen, botão "Apontar divergência" escondido pela rolagem | Testes manuais CT-M07 e CT-M09 | Aviso reestruturado, `whitespace-nowrap`, matrícula e CPF sob o nome do docente | `ef2ac1f`, `4d308f1` | CT-M07, CT-M09 |
| DEF-12 | Média | Funcional | A data "inativo desde" usava UTC: depois das 21h mostrava o dia seguinte | Teste manual CT-M08 | Formatador separado para instantes (fuso local) e para datas puras (UTC) | `bc72e02` | CT-W02 |
| DEF-13 | Baixa | Implantação | Com o front servido pela API, uma requisição `HEAD` a uma rota do React (usada por monitores de disponibilidade) recebia 404 | Teste manual com `curl -I` na Macro Entrega 4 | O *fallback* da SPA trata `HEAD` como `GET` | `c65ee35` | CT-I02 |

**Situação:** 13 defeitos encontrados, 13 corrigidos, 0 em aberto.

## 9. Riscos e limitações desta rodada

- **Redis/BullMQ:** nos testes automatizados a verificação de concorrência roda no próprio processo (sem Redis). O caminho com fila e worker é exercitado no job `docker` do CI.
- **Carga e navegadores (RNF-009, RNF-011):** planejados para a Macro Entrega 4, junto com a aplicação implantada.
- **Atualização (Macro Entrega 4):** a carga (RNF-011) e a verificação no ambiente implantado foram executadas (seção 10). Ficam para evolução os testes ponta a ponta automatizados (Playwright) e a matriz de navegadores (RNF-009); na Macro Entrega 4 o fluxo completo foi conferido manualmente no navegador, com as capturas do Manual do Usuário.

## 10. Macro Entrega 4: verificação da aplicação implantada

A aplicação é implantada no Render como **serviço único**: a API entrega também o build do React (mesma origem, sem Nginx), com PostgreSQL gerenciado e a fila de concorrência no próprio processo (sem Redis). A mesma imagem (`Dockerfile` da raiz) é verificada em três lugares:

| Ambiente | Como | Quando |
|---|---|---|
| Local, modo produção | API compilada com `NODE_ENV=production` e `WEB_DIST`, PostgreSQL 16 | A cada mudança da implantação |
| CI | Job `implantacao`: constrói a imagem, sobe com PostgreSQL e roda o script | A cada push |
| Render | Script contra a URL pública | Após cada implantação |

Script: `tools/verificar-implantacao.mjs` (sem dependências além do `socket.io-client` do projeto).

```bash
node tools/verificar-implantacao.mjs https://svad-9eix.onrender.com              # fumaça
node tools/verificar-implantacao.mjs https://svad-9eix.onrender.com --carga 25   # fumaça + carga (só leitura; limite do plano gratuito)
node tools/verificar-implantacao.mjs http://localhost:10000 --carga 200 --escrita  # carga com escrita (ambiente descartável)
node tools/verificar-implantacao.mjs https://svad-9eix.onrender.com --carga 200 --sem-pausa  # estresse (informativo)
```

### 10.1 Casos de teste da implantação

| ID | Cenário | Resultado esperado | Critério de validação |
|---|---|---|---|
| CT-I01 | Saúde da aplicação | `GET /api/v1/saude` → `{"status":"ok","banco":"ok"}` | API no ar e conectada ao banco |
| CT-I02 | Front-end publicado | `/` e uma rota profunda do React (`/coordenacao/grade`) devolvem o `index.html` | SPA funciona ao recarregar qualquer página (regressão DEF-13 com `HEAD`) |
| CT-I03 | Documentação da API | `GET /api/docs` → 200 | Swagger acessível |
| CT-I04 | Login e cookie | 200, token e cookie `HttpOnly`, `SameSite=Strict` e, em HTTPS, `Secure` | RNF-005 |
| CT-I05 | Renovação de sessão | `POST /auth/refresh` com o cookie → 200 | Front e API na mesma origem (motivo de não separar na Vercel) |
| CT-I06 | Grade do curso | Cursos e ofertas da coordenadora | Banco populado pelo seed |
| CT-I07 | Tempo real | Conexão WebSocket autenticada mantida | RNF-013 no ambiente implantado |
| CT-C01 | Carga (RNF-011) | 200 usuários virtuais simultâneos repetem 5 vezes o fluxo do coordenador (cursos, grade, pendências, notificações), com pausa de 1 a 3 s entre as ações; com `--escrita`, gravações de alocação validadas na mesma aula (pior caso do bloqueio por docente) | Nenhum erro e p95 ≤ 1.500 ms (RNF-001) |
| CT-C02 | Estresse (informativo) | Os mesmos 200 usuários **sem pausa**: 200 requisições simultâneas o tempo todo | Sem critério de aprovação: mede o limite do servidor |

### 10.2 Resultados

| Ambiente | Fumaça | Carga (200 usuários × 5 rodadas) | Evidência |
|---|---|---|---|
| Local, modo produção (08/12/2026) | ✅ 7/7 | ✅ CT-C01: 4.500 requisições, 0 erros; leitura p95 6 ms; escrita p95 17 ms. CT-C02 (estresse): p95 609 ms, 0 erros | `docs/testes/evidencias/05-implantacao-local.txt` |
| CI (job `implantacao`, 2 vCPU) | ✅ a cada push | ✅ CT-C01: 0 erros; leitura p95 20 ms; escrita p95 65 ms. CT-C02 (estresse): p95 597 ms, 0 erros. Na 1ª execução, sem pausa e como critério: p95 1.716 ms ❌ (ver nota) | GitHub Actions, execução de 08/12/2026 |
| Render, plano gratuito: 0,1 CPU e 512 MB (08/12/2026) | ✅ 7/7 | ❌ CT-C01 com 200 usuários: 2.707 requisições, 1.293 erros (502), leitura p95 16.862 ms. Capacidade medida: 25 usuários ✅ (p95 499 ms, 0 erros); 50 ❌ (p95 3.479 ms); 100 ❌ (p95 8.626 ms, 114 erros 502) | `docs/testes/evidencias/06-implantacao-render.txt` |

**Nota sobre o modelo de carga.** A primeira versão do script, gerada pela IA, disparava os 200 usuários sem nenhuma pausa: na prática, 200 requisições simultâneas o tempo todo, o que equivale a milhares de pessoas usando o sistema. Na máquina local passou (p95 444 ms), mas no runner do CI deu p95 de 1.716 ms e o job falhou. O RNF-011 fala de 200 usuários simultâneos, e uma pessoa leva alguns segundos entre uma ação e outra. Por isso o critério passou a usar pausa de 1 a 3 s (CT-C01), e o teste sem pausa ficou como estresse informativo (CT-C02), com os números registrados acima, sem esconder o resultado.

**Nota sobre o Render.** O RNF-011 (200 usuários com p95 ≤ 1.500 ms) foi comprovado com a mesma imagem Docker no ambiente local e no CI (2 vCPU), mas **não** no plano gratuito do Render, que tem 0,1 CPU: ali o limite fica em torno de 25 usuários simultâneos, e acima de ~100 o Render responde 502 enquanto o processo está saturado. É uma limitação de infraestrutura, não de código. O critério não foi afrouxado; para atender ao RNF-011 em produção, o serviço precisa de um plano com CPU dedicada (ex.: Starter ou superior). No Render, a carga roda só com leitura, para não alterar os dados de demonstração.

**Observação sobre o plano gratuito:** o serviço do Render dorme após 15 minutos sem acesso e tem 0,1 CPU. O primeiro acesso depois do sono leva cerca de 1 minuto, e os tempos de resposta sob carga são maiores que no ambiente local. Para a avaliação, o serviço deve ser "acordado" alguns minutos antes.
