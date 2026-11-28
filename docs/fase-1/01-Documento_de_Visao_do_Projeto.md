# Documento de Visão do Projeto (DVP)

## 1. Descrição do Problema e Contexto

Em instituições de ensino superior, a alocação de docentes em disciplinas é feita de forma **descentralizada**: cada coordenador de curso monta a sua grade em planilhas Excel isoladas e as envia à Secretaria Acadêmica. Não há comunicação prévia entre as coordenações nem validação cruzada automática. O resultado são **choques de horário recorrentes**, ou seja, um mesmo professor associado a duas disciplinas de cursos diferentes no mesmo dia e horário.

O choque só é percebido quando a Secretaria digita as planilhas no sistema acadêmico oficial. Nesse momento a planilha volta para o coordenador, os horários são renegociados entre coordenações e o ciclo recomeça. Isso gera:

- **retrabalho** da Secretaria (redigitação e devolução de arquivos);
- **atraso na consolidação** das grades semestrais;
- **desgaste entre coordenações** na renegociação de horários;
- **falta de visibilidade** do professor sobre onde a sua disponibilidade foi usada;
- **duplicidade de cadastros** de um mesmo professor por coordenações diferentes.

## 2. Justificativa

O SVAD elimina o problema na origem: em vez de detectar o choque **depois** que a grade está pronta, o sistema valida cada alocação **no momento em que ela é feita**. Com isso:

- a Secretaria recebe apenas grades já validadas e homologadas;
- os coordenadores trabalham num ambiente único, com salvamento automático e pendências visíveis;
- os professores ganham previsibilidade e autonomia sobre a própria agenda;
- a Gestão Acadêmica passa a ter auditoria completa (quem acessou, quem alterou e quando).

## 3. Objetivos

### 3.1 Objetivo geral

Desenvolver uma plataforma web centralizada para mediar e validar, em tempo real, a alocação de docentes em disciplinas, impedindo alocações em horários coincidentes e gerenciando o ciclo de vida da oferta acadêmica.

### 3.2 Objetivos específicos

1. Bloquear em tempo real a alocação de um docente em mais de um curso no mesmo dia e horário, orientando a abertura de chamado quando o outro curso já estiver homologado.
2. Manter um cadastro unificado de professores por CPF, com identificador gerado automaticamente e reutilizável por todas as coordenações.
3. Oferecer um fluxo de exceção, explícito e registrado, para unificação de turmas do mesmo curso e disciplina.
4. Controlar o status de cada oferta por meio de 4 estados visuais: <span class="st cinza">Não Iniciado</span> <span class="st amarelo">Rascunho</span> <span class="st laranja">Em Conflito</span> <span class="st verde">Homologado</span>.
5. Prover painéis específicos para Coordenadores, Professores, Secretaria Acadêmica e Gestão Acadêmica.
6. Permitir que a Secretaria inative docentes desligados, a partir de comunicação do RH.
7. Fazer a carga inicial de disciplinas, cursos e ofertas a partir do sistema acadêmico principal, usando o **código da disciplina** como chave.
8. Sugerir automaticamente, com inteligência artificial, horários alternativos quando houver conflito.

### 3.3 Indicadores de sucesso

| Indicador | Meta para o MVP |
|---|---|
| Choques entre cursos que chegam à Secretaria | **0** (todos barrados ou resolvidos antes da homologação) |
| Devoluções de grade pela Secretaria por choque | redução de **100%** em relação ao processo por planilha |
| Cadastros duplicados de docentes | **0** (unicidade por CPF) |
| Tempo de resposta da validação de conflito | **≤ 1,5 s** (RNF-001) |
| Conflitos resolvidos com sugestão da IA | acompanhar a taxa de aceite (meta inicial: ≥ 40%) |

## 4. Público-Alvo e Stakeholders

| Perfil | Quem é | O que faz no SVAD | Principal ganho |
|---|---|---|---|
| **Coordenador de Curso** | Responsável pela grade de um ou mais cursos | Cadastra/vincula docentes, monta a grade, resolve pendências e conflitos, homologa ofertas | Fim da renegociação tardia; grade validada enquanto é montada |
| **Professor** | Docente da instituição | Declara disponibilidade, acompanha onde foi alocado, solicita alterações fora do prazo | Visibilidade e controle da própria agenda |
| **Secretaria Acadêmica** | Equipe que registra as grades no sistema oficial | Consulta ofertas homologadas, aponta divergências cadastrais, inativa docentes | Recebe apenas grades sem conflito |
| **Gestão Acadêmica** | Diretoria / pró-reitoria | Define semestre e prazos, acompanha o progresso global, audita acessos e transições | Governança e auditoria do processo |

Stakeholders indiretos: **RH** (origem das comunicações de desligamento), **TI institucional** (dona do sistema acadêmico principal, de onde vem a carga inicial) e **alunos** (beneficiados por grades estáveis e publicadas no prazo).

## 5. Escopo

### 5.1 Dentro do escopo (MVP)

- Importação inicial de cursos, disciplinas e ofertas do sistema principal.
- Cadastro e vínculo único de docentes por CPF; inativação pela Secretaria.
- Declaração de disponibilidade pelo professor e solicitação de alteração fora do prazo.
- Montagem da grade com validação de conflito em tempo real, autosave e central de pendências.
- Unificação de turmas do mesmo curso/disciplina com confirmação explícita.
- Máquina de estados da oferta e homologação.
- Painel da Secretaria com log de acesso obrigatório e apontamento de divergências.
- Painel da Gestão com priorização de pendências, prazos e auditoria.
- Sugestão de horários alternativos por IA ao detectar conflito.

### 5.2 Fora do escopo (MVP)

- Escrita automática no sistema acadêmico oficial (a Secretaria continua registrando lá).
- Alocação de **salas** e recursos físicos.
- Montagem automática da grade inteira (a IA só sugere alternativas pontuais).
- Plataforma de chamados própria (o SVAD aponta para a plataforma já existente na instituição).
- Aplicativo mobile nativo (a aplicação web será responsiva).
- Alertas preditivos de risco de prazo por IA (planejado para depois do MVP, PB-16).

### 5.3 Premissas e restrições

- O sistema acadêmico principal consegue exportar cursos, disciplinas e ofertas (arquivo CSV/planilha ou API).
- O código da disciplina é único e estável no sistema principal.
- Cada usuário acessa com conta própria e um papel definido (RBAC).
- O CPF é dado pessoal: tratamento conforme a **LGPD** (Lei 13.709/2018).

## 6. Visão da Solução Proposta

### 6.1 Ciclo de vida da oferta

| Estado | Cor | Significado |
|---|---|---|
| Não Iniciado | <span class="st cinza">Cinza</span> | Oferta importada, sem docente, dia ou horário atribuídos |
| Rascunho | <span class="st amarelo">Amarelo</span> | Preenchimento parcial com autosave; aparece na central de pendências |
| Em Conflito | <span class="st laranja">Laranja</span> | Choque de horário com outro curso (ainda não homologado) a ser resolvido |
| Homologado | <span class="st verde">Verde</span> | Oferta validada e travada; liberada para a Secretaria |

### 6.2 Módulos

1. **Setup / Importação**: carga inicial a partir do sistema principal.
2. **Gestão Docente**: cadastro único por CPF, vínculo a cursos, inativação.
3. **Coordenação**: montagem da grade, validação de conflitos, unificação de turmas, central de pendências e homologação.
4. **Professor**: disponibilidade, agenda e solicitações fora do prazo.
5. **Secretaria Acadêmica**: consulta de homologados com log, apontamento de divergências.
6. **Gestão Acadêmica**: dashboard priorizado, semestre e prazos, auditoria.
7. **Inteligência Artificial**: sugestão de horários alternativos.


## 7. Aplicação da Inteligência Artificial neste artefato

| Etapa | Uso da IA | Revisão crítica da equipe |
|---|---|---|
| Contextualização do problema | Organizar os relatos do processo atual por planilhas em causas e consequências | Mantivemos só os impactos que observamos no processo real; descartamos generalizações (por exemplo, "perda de alunos") |
| Objetivos e escopo | Sugerir objetivos específicos e a lista "fora do escopo" | Tiramos "alocação de salas" do MVP por aumentar demais a complexidade; incluímos a premissa sobre o código de disciplina |
| Indicadores | Propor métricas mensuráveis | Ajustamos as metas para valores verificáveis no próprio sistema |
