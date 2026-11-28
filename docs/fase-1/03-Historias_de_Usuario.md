# Histórias de Usuário

## 1. Formato adotado

Cada história segue o modelo **Como / Quero / Para que**, com critérios de aceitação em **BDD** (Dado / Quando / Então). Cada uma indica os requisitos que atende e o item de backlog correspondente. Estimativas em *story points* (escala Fibonacci) estão no Product Backlog.

| ID | História | Ator | Requisitos | Backlog |
|---|---|---|---|---|
| US-01 | Cadastro e vínculo de docente por CPF | Coordenador | RF-002, RF-007 | PB-02 |
| US-02 | Validação de conflito e unificação de turmas | Coordenador | RF-003, RF-005, RF-020 | PB-03, PB-05 |
| US-03 | Navegação livre e central de pendências | Coordenador | RF-004 | PB-06, PB-07 |
| US-04 | Agenda do professor | Professor | RF-010 | PB-11 |
| US-05 | Devolução por divergência cadastral | Secretaria | RF-013 | PB-10 |
| US-06 | Inativação de docente desligado | Secretaria | RF-014 | PB-13 |
| US-07 | Sugestão de horários com IA | Coordenador | RF-019 | PB-14 |
| US-08 | Declaração de disponibilidade | Professor | RF-008, RF-009, RF-021 | PB-11 |
| US-09 | Homologação da oferta | Coordenador | RF-006, RF-023 | PB-04 |
| US-10 | Consulta e exportação com log | Secretaria | RF-011, RF-012, RF-022 | PB-08, PB-09 |
| US-11 | Semestre, prazos e dashboard | Gestão | RF-015, RF-016 | PB-12 |
| US-12 | Importação inicial | Gestão / TI | RF-001 | PB-01 |
| US-13 | Auditoria de acessos e transições | Gestão | RF-017, RF-018 | PB-12 |

## 2. Histórias

### US-01: Cadastro e vínculo de docente por CPF
**Como** Coordenador de Curso, **quero** cadastrar um docente pelo CPF ou vinculá-lo se ele já existir, **para que** eu possa associá-lo às disciplinas do meu curso sem duplicar registros.

- **Dado que** informo um CPF ainda não cadastrado, **quando** preencho Nome, CPF e E-mail e salvo, **então** o sistema gera um ID único (ex.: `DOC-000123`) e vincula o docente ao meu curso.
- **Dado que** informo um CPF já cadastrado por outra coordenação, **quando** confirmo a busca, **então** o sistema exibe *"Docente já cadastrado no sistema"* e abre a aba de vínculo rápido, sem criar outro registro.
- **Dado que** informo um CPF com dígitos verificadores inválidos, **quando** tento salvar, **então** o sistema indica o erro no campo e não salva.

### US-02: Validação de conflito e unificação de turmas
**Como** Coordenador de Curso, **quero** ser alertado sobre choques de horário e poder unificar turmas do mesmo curso, **para que** a grade seja viável antes de chegar à Secretaria.

- **Dado que** aloco o Professor A num horário já ocupado por ele no Curso B **não homologado**, **quando** a alocação é gravada, **então** as ofertas dos dois cursos ficam <span class="st laranja">Em Conflito</span> e os dois coordenadores e o professor são notificados.
- **Dado que** o horário já está ocupado no Curso B **homologado**, **quando** tento alocar, **então** a alocação é recusada e o sistema orienta a abertura de chamado.
- **Dado que** aloco o Professor A no mesmo horário para 2 turmas do **mesmo curso e disciplina**, **quando** o choque é detectado, **então** o sistema pergunta *"As turmas estarão juntas nessa aula?"*; se eu responder "Sim", grava a unificação; se responder "Não", a alocação não é feita.
- **Dado que** dois coordenadores alocam o mesmo professor no mesmo horário ao mesmo tempo, **quando** as duas gravações acontecem, **então** em até 5 s as duas ofertas ficam Em Conflito e todos são notificados.

### US-03: Navegação livre e central de pendências
**Como** Coordenador de Curso, **quero** navegar entre disciplinas mesmo com informações pendentes, **para que** meu trabalho não seja interrompido.

- **Dado que** deixo o dia ou horário de uma oferta em branco e mudo de tela, **quando** saio, **então** a oferta fica salva como <span class="st amarelo">Rascunho</span> e a navegação não é bloqueada.
- **Dado que** há pendências nos meus cursos, **quando** clico ou passo o mouse no ícone global de notificações (presente em todas as telas), **então** vejo a lista de pendências com atalhos para editar cada uma.

### US-04: Agenda do professor
**Como** Professor, **quero** ver onde e em quais cursos minha disponibilidade foi usada, **para que** eu acompanhe minha agenda.

- **Dado que** acesso meu painel, **quando** abro a agenda, **então** vejo as disciplinas, cursos, dias e horários em que fui alocado, com o status de cada uma.
- **Dado que** uma alocação minha entra em conflito, **quando** isso acontece, **então** recebo uma notificação.

### US-05: Devolução por divergência cadastral
**Como** integrante da Secretaria Acadêmica, **quero** registrar divergências quando o professor não é localizado ou tem matrícula duplicada no sistema oficial, **para que** o coordenador corrija antes do registro final.

- **Dado que** identifico um erro de matrícula de um docente, **quando** clico em *"Registrar Apontamento Cadastral"* e descrevo o problema, **então** a oferta volta para Rascunho, o coordenador é notificado e um alerta aparece no painel da Gestão.

### US-06: Inativação de docente desligado
**Como** integrante da Secretaria Acadêmica, **quero** inativar professores desligados, **para que** não recebam novas alocações.

- **Dado que** recebo o aviso de desligamento do RH, **quando** altero o status do professor para `Inativo`, **então** o sistema bloqueia novas alocações desse docente.
- **Dado que** o docente inativado tem alocações em ofertas não homologadas, **quando** ele é inativado, **então** essas ofertas voltam para Rascunho e os coordenadores são notificados.

### US-07: Sugestão de horários com IA
**Como** Coordenador de Curso, **quero** receber recomendações de horários livres quando ocorre um conflito, **para que** eu encontre rapidamente uma alternativa.

- **Dado que** ocorre um choque ao alocar um professor, **quando** o aviso de conflito aparece, **então** o assistente apresenta de 2 a 3 sugestões de dia/horário que respeitam a disponibilidade do docente e não criam novos choques.
- **Dado que** escolho uma sugestão, **quando** clico em "Aplicar", **então** a alocação é alterada e o conflito é reavaliado.
- **Dado que** não existe horário viável, **quando** o conflito aparece, **então** o sistema informa que não há sugestões e oferece abrir a negociação com os coordenadores envolvidos.

### US-08: Declaração de disponibilidade
**Como** Professor, **quero** marcar os dias e horários em que posso lecionar, **para que** os coordenadores me aloquem apenas quando estou disponível.

- **Dado que** estou dentro do prazo do semestre, **quando** marco ou desmarco horários na matriz, **então** a disponibilidade é salva na hora.
- **Dado que** o prazo terminou, **quando** tento alterar, **então** o sistema pede justificativa e cria uma solicitação para aprovação do coordenador.

### US-09: Homologação da oferta
**Como** Coordenador de Curso, **quero** homologar as ofertas completas, **para que** fiquem disponíveis para a Secretaria.

- **Dado que** todas as aulas da oferta têm docente ativo, dia e horário, sem conflitos, **quando** clico em "Homologar", **então** a oferta fica <span class="st verde">Homologado</span> e travada.
- **Dado que** a oferta tem pendência ou conflito, **quando** tento homologar, **então** o botão fica desabilitado e o sistema mostra o motivo.

### US-10: Consulta e exportação com log
**Como** integrante da Secretaria Acadêmica, **quero** consultar e exportar as ofertas homologadas por curso, **para que** eu as registre no sistema oficial.

- **Dado que** abro o painel, **quando** seleciono um curso, **então** vejo apenas as ofertas homologadas desse curso e o acesso é registrado no log (usuário, data e hora).
- **Dado que** clico em "Exportar", **quando** o arquivo é gerado, **então** a exportação também é registrada no log.

### US-11: Semestre, prazos e dashboard
**Como** Gestão Acadêmica, **quero** definir o semestre e seus prazos e acompanhar o progresso de cada curso, **para que** a grade seja consolidada a tempo.

- **Dado que** crio o semestre, **quando** informo os prazos de disponibilidade e de alocação, **então** eles passam a valer para professores e coordenadores.
- **Dado que** abro o dashboard, **quando** ele carrega, **então** os cursos aparecem ordenados por prioridade: Não Iniciado, depois Rascunho, depois Em Conflito.

### US-12: Importação inicial
**Como** Gestão Acadêmica, **quero** importar cursos, disciplinas e ofertas do sistema principal, **para que** os coordenadores comecem com as ofertas já criadas.

- **Dado que** envio o arquivo de importação, **quando** o processamento termina, **então** as ofertas são criadas como Não Iniciado e vejo um relatório com as linhas aceitas e rejeitadas.
- **Dado que** o arquivo traz um código de disciplina já existente, **quando** é importado, **então** a disciplina é atualizada, sem duplicar.

### US-13: Auditoria de acessos e transições
**Como** Gestão Acadêmica, **quero** consultar o histórico de status e os acessos da Secretaria, **para que** eu audite o processo.

- **Dado que** abro a auditoria, **quando** filtro por curso ou período, **então** vejo as transições de status (de → para, autor, data) e os acessos e exportações da Secretaria.

## 3. Aplicação da Inteligência Artificial neste artefato

| Etapa | Uso da IA | Revisão crítica da equipe |
|---|---|---|
| Cobertura | Comparar as histórias com os RFs para achar requisitos sem história | Criamos US-08 a US-13 para cobrir disponibilidade, homologação, Secretaria, Gestão e importação |
| Critérios de aceitação | Sugerir cenários negativos (CPF inválido, sem horário viável, docente inativado) | Mantivemos os cenários testáveis; removemos os que dependiam de integrações fora do MVP |
