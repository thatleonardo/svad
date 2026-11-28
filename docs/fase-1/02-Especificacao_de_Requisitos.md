# Especificação de Requisitos (ER)

## 1. Introdução

Este documento especifica as **regras de negócio (RN)**, os **requisitos funcionais (RF)** e os **requisitos não funcionais (RNF)** do SVAD. Cada item tem um código único para rastreabilidade com as Histórias de Usuário (US), o Product Backlog (PB) e os artefatos de arquitetura.

**Glossário rápido**

| Termo | Definição |
|---|---|
| Oferta | Uma disciplina de um curso, numa turma, num semestre (ex.: *Algoritmos – Turma A – Eng. Software – 2027.1*) |
| Alocação | Atribuição de um docente a uma oferta num dia da semana e intervalo de horário |
| Choque / conflito | Duas alocações do mesmo docente com intervalos de horário sobrepostos no mesmo dia |
| Homologação | Validação final da oferta pelo coordenador; trava edições diretas |
| Chamado | Solicitação formal na plataforma de chamados já existente na instituição |

## 2. Regras de Negócio (RN)

| Código | Regra | Descrição |
|---|---|---|
| RN-001 | Ciclo de vida e cores | Toda oferta está em exatamente um status: <span class="st cinza">Não Iniciado</span>, <span class="st amarelo">Rascunho</span>, <span class="st laranja">Em Conflito</span> ou <span class="st verde">Homologado</span>. Toda transição é registrada no histórico. |
| RN-002 | Bloqueio de choque entre cursos distintos | Um docente não pode ficar alocado no mesmo dia e horário em cursos diferentes. Se a oferta já ocupada estiver **Homologada**, a nova alocação é **recusada** e o sistema orienta a abertura de chamado. Se ela **não** estiver homologada, a alocação é registrada, as ofertas envolvidas vão para **Em Conflito** e nenhuma delas pode ser homologada até o conflito ser resolvido. |
| RN-003 | Unificação no mesmo curso | O choque é permitido **somente** entre turmas diferentes do **mesmo curso e da mesma disciplina**, mediante confirmação explícita do coordenador ("As turmas estarão juntas nessa aula?"). A unificação é registrada com autor e data. |
| RN-004 | Concorrência simultânea | Gravações concorrentes envolvendo o mesmo docente são serializadas. Uma rotina assíncrona de verificação reconfere as alocações gravadas e, se encontrar choque, marca as ofertas como **Em Conflito** e notifica coordenadores e docente. |
| RN-005 | Janela de disponibilidade | O professor altera a própria disponibilidade livremente até o prazo definido pela Gestão. Depois do prazo, a alteração exige solicitação com justificativa e aprovação do coordenador. |
| RN-006 | Imutabilidade pós-homologação | Ofertas homologadas não aceitam alterações diretas. Mudanças posteriores exigem chamado e reabertura autorizada pela Gestão Acadêmica. |
| RN-007 | Log obrigatório da Secretaria | Toda visualização ou exportação de dados homologados pela Secretaria registra usuário, ação, data e hora numa tabela de auditoria **imutável** (sem edição ou exclusão). |
| RN-008 | Unicidade por CPF | O CPF identifica o docente de forma única. Se já houver cadastro feito por outra coordenação, o sistema avisa e abre o vínculo rápido em vez de criar outro registro. |
| RN-009 | ID único do docente | Todo novo docente recebe um identificador gerado automaticamente pelo sistema (ex.: `DOC-000123`). |
| RN-010 | Inativação por desligamento | Só a Secretaria Acadêmica pode inativar um docente. Docentes inativos não recebem novas alocações; alocações já homologadas são sinalizadas à Gestão. |
| RN-011 | Navegação livre com pendências | Ofertas incompletas ficam salvas como Rascunho, sem impedir a navegação ou a edição de outras ofertas. |
| RN-012 | Notificação multi-curso | Não há limite de cursos num conflito; todos os coordenadores envolvidos e o docente são notificados ao mesmo tempo. |
| RN-013 | Devolução por divergência cadastral | Uma divergência apontada pela Secretaria devolve a oferta para Rascunho, notifica o coordenador e registra alerta no painel da Gestão. |
| RN-014 | Pré-requisitos da homologação | Uma oferta só pode ser homologada se todas as aulas tiverem docente, dia e horário, se nenhuma estiver em conflito e se o docente estiver ativo. |
| RN-015 | Respeito à disponibilidade | Uma alocação fora da disponibilidade declarada pelo docente gera aviso ao coordenador e exige confirmação. |

> **Esclarecimento sobre RN-002.** "Bloqueio estrito" vale de forma absoluta contra ofertas homologadas. Entre ofertas ainda em edição, o choque é registrado como conflito em vez de impedido, porque o coordenador que chegou primeiro não deve "ganhar" automaticamente: os dois coordenadores negociam, com apoio das sugestões da IA. A homologação fica bloqueada até a resolução (RN-014), então **nenhum choque chega à Secretaria**.

## 3. Requisitos Funcionais (RF)

### 3.1 Carga inicial e setup

| Código | Requisito | Atende |
|---|---|---|
| RF-001 | Importar cursos, disciplinas e ofertas do sistema principal (arquivo CSV/XLSX ou API), usando o **código da disciplina** como chave e informando linhas rejeitadas | — |
| RF-002 | Cadastrar docente com Nome, CPF (com validação dos dígitos verificadores) e e-mail válido, gerando ID automático | RN-008, RN-009 |

### 3.2 Módulo do Coordenador de Curso

| Código | Requisito | Atende |
|---|---|---|
| RF-003 | Alocar docente informando dia da semana e horário, com checagem automática de conflito em tempo real | RN-002, RN-015 |
| RF-004 | Salvar automaticamente como Rascunho e exibir ícone global de pendências (clique/hover) em todas as telas | RN-011 |
| RF-005 | Exibir modal "As turmas estarão juntas nessa aula?" ao detectar choque no mesmo curso/disciplina e registrar a unificação | RN-003 |
| RF-006 | Homologar ofertas (uma a uma ou o curso inteiro), travando a edição | RN-006, RN-014 |
| RF-007 | Buscar docente por CPF e vinculá-lo ao curso quando já cadastrado | RN-008 |
| RF-020 | Exibir o detalhe de um conflito (cursos, coordenadores e horários envolvidos) e permitir resolvê-lo realocando ou desfazendo uma alocação | RN-002, RN-012 |
| RF-021 | Aprovar ou recusar solicitações de alteração fora do prazo dos professores do curso | RN-005 |

### 3.3 Módulo do Professor

| Código | Requisito | Atende |
|---|---|---|
| RF-008 | Marcar a matriz de dias e horários disponíveis no semestre | RN-005 |
| RF-009 | Solicitar alteração de disponibilidade fora do prazo, com justificativa e histórico | RN-005 |
| RF-010 | Visualizar a própria agenda: cursos, disciplinas, horários e status de cada alocação | — |

### 3.4 Módulo da Secretaria Acadêmica

| Código | Requisito | Atende |
|---|---|---|
| RF-011 | Consultar ofertas homologadas organizadas e filtradas por curso | — |
| RF-012 | Registrar automaticamente usuário, data e hora a cada visualização ou exportação | RN-007 |
| RF-013 | Registrar apontamento de divergência cadastral (docente não localizado, matrícula duplicada etc.), devolvendo a oferta para Rascunho | RN-013 |
| RF-014 | Inativar docente a partir de comunicação de desligamento do RH | RN-010 |
| RF-022 | Exportar as ofertas homologadas de um curso em CSV/XLSX | RN-007 |

### 3.5 Módulo da Gestão Acadêmica

| Código | Requisito | Atende |
|---|---|---|
| RF-015 | Dashboard global por curso com prioridade visual: 1º Não Iniciado, 2º Rascunho, 3º Em Conflito | — |
| RF-016 | Criar semestre e definir prazos de disponibilidade e de alocação | RN-005 |
| RF-017 | Consultar quais ofertas e cursos foram visualizados ou exportados pela Secretaria | RN-007 |
| RF-018 | Consultar histórico de transições de status e alterações cadastrais | RN-001 |
| RF-023 | Reabrir uma oferta homologada mediante número de chamado | RN-006 |

### 3.6 Módulo de Inteligência Artificial

| Código | Requisito | Atende |
|---|---|---|
| RF-019 | Ao detectar conflito, sugerir de 2 a 3 dias/horários alternativos que respeitem a disponibilidade do docente e não criem novos choques, aplicáveis com 1 clique | RN-002, RN-015 |

### 3.7 Transversais

| Código | Requisito |
|---|---|
| RF-024 | Autenticação por e-mail e senha, com perfil (papel) definido por usuário |
| RF-025 | Central de notificações em tempo real (conflitos, devoluções, solicitações) |

## 4. Requisitos Não Funcionais (RNF)

| Código | Categoria | Requisito | Como verificar |
|---|---|---|---|
| RNF-001 | Desempenho | A validação de conflito responde em até **1,5 s** (p95) | Teste de carga na rota de alocação |
| RNF-002 | Acessibilidade | Status usam **texto e ícone** além da cor; contraste mínimo WCAG 2.1 AA | Revisão com checklist WCAG e simulador de daltonismo |
| RNF-003 | Desempenho | A rotina assíncrona de concorrência conclui em até **5 s** após a gravação | Teste automatizado com gravações paralelas |
| RNF-004 | Segurança | Controle de acesso por papel (**RBAC**): Coordenador, Professor, Secretaria, Gestão; o coordenador só edita os próprios cursos | Testes de autorização por rota |
| RNF-005 | Segurança | Senhas com hash forte (Argon2/bcrypt); comunicação apenas por **HTTPS**; sessão expira após inatividade | Revisão de configuração |
| RNF-006 | Privacidade (LGPD) | O CPF aparece **mascarado** nas telas (`***.456.789-**`), exceto para a Secretaria; dados pessoais não são enviados a serviços externos de IA | Revisão de telas e do motor de IA |
| RNF-007 | Auditoria | Logs de acesso e histórico de status são somente-inclusão (append-only) e guardados por no mínimo 5 anos | Teste que tenta alterar/excluir log |
| RNF-008 | Usabilidade | Um coordenador consegue alocar um docente em no máximo **3 cliques** a partir da grade; autosave sem botão "salvar" | Teste de usabilidade com roteiro |
| RNF-009 | Compatibilidade | Funciona nas duas últimas versões de Chrome, Edge e Firefox; layout responsivo a partir de 360 px | Teste manual/automatizado (Playwright) |
| RNF-010 | Disponibilidade | Disponibilidade de **99%** no período de montagem de grade; backup diário do banco | Monitoramento e restauração de teste |
| RNF-011 | Escalabilidade | Suporta ao menos **200 usuários simultâneos** e 5.000 ofertas por semestre sem violar o RNF-001 | Teste de carga |
| RNF-012 | Manutenibilidade | Código com testes automatizados (cobertura ≥ 70% nas regras de negócio), lint e padrões documentados | Relatório de CI |
| RNF-013 | Tempo real | Notificações de conflito chegam aos envolvidos em até **3 s** | Teste com duas sessões abertas |

## 5. Rastreabilidade resumida

| Regra | Requisitos | Histórias | Backlog |
|---|---|---|---|
| RN-001 | RF-018 | US-02, US-09 | PB-04 |
| RN-002 / RN-012 | RF-003, RF-020 | US-02 | PB-03 |
| RN-003 | RF-005 | US-02 | PB-05 |
| RN-004 | — | US-02 | PB-15 |
| RN-005 | RF-008, RF-009, RF-016, RF-021 | US-08, US-11 | PB-11 |
| RN-006 / RN-014 | RF-006, RF-023 | US-09 | PB-04 |
| RN-007 | RF-012, RF-017, RF-022 | US-10 | PB-09 |
| RN-008 / RN-009 | RF-002, RF-007 | US-01 | PB-02 |
| RN-010 | RF-014 | US-06 | PB-13 |
| RN-011 | RF-004 | US-03 | PB-06, PB-07 |
| RN-013 | RF-013 | US-05 | PB-10 |
| RN-015 | RF-003, RF-019 | US-07 | PB-14 |

## 6. Aplicação da Inteligência Artificial neste artefato

| Etapa | Uso da IA | Revisão crítica da equipe |
|---|---|---|
| Elicitação | Gerar perguntas de entrevista e casos de borda (concorrência, docente inativo, conflito com 3+ cursos) | Os casos de borda viraram RN-004, RN-012 e RN-014 |
| Consistência | Procurar contradições entre regras | A IA apontou o conflito entre "bloqueio estrito" (RN-002) e o status "Em Conflito"; a equipe decidiu a interpretação registrada no esclarecimento da RN-002 |
| RNF | Sugerir requisitos não funcionais por categoria (ISO/IEC 25010) | Mantivemos só RNFs com forma objetiva de verificação; descartamos metas genéricas como "sistema rápido" |
