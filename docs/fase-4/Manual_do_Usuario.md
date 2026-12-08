# Manual do Usuário

## 1. Apresentação

O **SVAD — Sistema de Validação e Alocação Docente sem Conflitos** ajuda a montar a grade de aulas do semestre sem choques de horário entre cursos. Cada perfil tem uma área própria:

Quadro: Perfis do SVAD

| Perfil | O que faz no SVAD |
|---|---|
| **Coordenação de curso** | Monta a grade do curso, aloca docentes, resolve conflitos (com sugestões da IA) e homologa as ofertas |
| **Professor(a)** | Declara a disponibilidade semanal e acompanha a própria agenda |
| **Secretaria Acadêmica** | Consulta e exporta as ofertas homologadas, aponta divergências e inativa docentes desligados |
| **Gestão Acadêmica** | Define o semestre e os prazos, acompanha o andamento, reabre ofertas por chamado, audita e importa dados |

Este manual descreve as principais funcionalidades e os fluxos de uso de cada perfil. As telas foram capturadas do sistema em funcionamento, com os dados fictícios do cenário de demonstração.

### 1.1 Como acessar

Quadro: Acesso ao sistema

| Item | Valor |
|---|---|
| Endereço | {{APP_URL}} |
| Navegadores | Chrome, Edge ou Firefox atualizados, em computador ou tablet (a partir de 360 px de largura) |
| Primeiro acesso do dia | O servidor gratuito "dorme" após 15 minutos sem uso: o primeiro acesso pode levar cerca de 1 minuto. Depois disso, o sistema responde normalmente |

### 1.2 Contas de demonstração

Todas as contas usam a senha **`svad123`**. Os nomes, CPFs e e-mails são fictícios.

Quadro: Contas de demonstração

| Perfil | E-mail |
|---|---|
| Coordenação (Engenharia de Software) | `marina.souza@svad.edu.br` |
| Coordenação (Ciência da Computação) | `joao.ferreira@svad.edu.br` |
| Professor(a) | `ana.lima@svad.edu.br` |
| Secretaria Acadêmica | `carlos.mendes@svad.edu.br` |
| Gestão Acadêmica | `helena.prado@svad.edu.br` |

### 1.3 Conceitos básicos

- **Oferta:** uma disciplina oferecida a uma turma no semestre (ex.: Algoritmos e Programação, turma A). Cada oferta tem uma ou mais **aulas semanais**, cada uma com docente, dia e horário.
- **Status da oferta:** sempre exibido com **cor, ícone e texto**:

Quadro: Status de uma oferta

| Status | Significado |
|---|---|
| **Não Iniciado** | Nenhuma aula preenchida |
| **Rascunho** | Em preenchimento; pode ser alterada livremente |
| **Em Conflito** | O docente tem outra aula no mesmo horário, em outro curso. Não pode ser homologada até a resolução |
| **Homologado** | Aprovada pela coordenação e travada. Só muda por reabertura da Gestão, com número de chamado |

- **Salvamento automático:** não há botão "Salvar" na alocação. Cada alteração é gravada e validada na hora.

## 2. Funcionalidades comuns

### 2.1 Entrar e sair

1. Abra o endereço do sistema e informe o **e-mail institucional** e a **senha**.
2. Clique em **Entrar**. O SVAD abre direto na área do seu perfil.
3. Para sair, use o ícone de saída no canto superior direito.

Por segurança, depois de várias tentativas com senha errada o acesso daquele e-mail fica bloqueado por alguns minutos. A sessão é renovada sozinha enquanto a aba estiver aberta.

Figura: Tela de login

![Tela de login](telas/01-login.png)

### 2.2 Cabeçalho, notificações e pendências

Em todas as telas, o cabeçalho mostra o **semestre ativo**, o **sino de notificações** e o seu nome e perfil. As notificações (por exemplo, "um conflito envolve a sua oferta") chegam **em tempo real**, sem recarregar a página. A coordenação também tem o botão **Pendências** (seção 3.2). A barra lateral mostra o menu do perfil e, no rodapé, o prazo de alocação do semestre.

## 3. Coordenação de curso

### 3.1 Grade do curso

É a tela inicial da coordenação. No topo ficam os totais por status; abaixo, a lista de ofertas do curso com as aulas, o status e a ação de cada linha:

- **Editar:** abre a oferta para alocar docentes (seção 3.3).
- **Resolver:** aparece nas ofertas em conflito e leva ao conflito (seção 3.5).
- **travada:** a oferta está homologada.

Use a busca para filtrar por disciplina ou docente. O botão **Homologar prontas** homologa de uma vez todas as ofertas completas e sem conflito.

Figura: Coordenação — grade do curso

![Grade do curso](telas/02-coord-grade.png)

### 3.2 Central de pendências

O botão **Pendências** lista tudo o que ainda precisa da sua atenção: conflitos, aulas incompletas, ofertas não iniciadas, ofertas prontas para homologar e solicitações de professores fora do prazo. Clique em um item para ir direto à ação.

Figura: Coordenação — central de pendências

![Central de pendências](telas/03-coord-pendencias.png)

### 3.3 Alocar docente em uma oferta

1. Na grade, clique em **Editar** na oferta desejada.
2. Em cada aula, escolha o **Docente** (só aparecem docentes ativos vinculados ao curso), o **Dia da semana** e o **Horário**.
3. A alteração é salva e validada automaticamente ("Salvo" no canto da aula). À direita, o quadro **Disponibilidade** mostra os horários livres do docente (✓), os já ocupados por algum curso e os indisponíveis.
4. Use **Adicionar aula semanal** se a disciplina tiver mais de um encontro na semana.
5. Quando a oferta estiver completa e sem conflito, clique em **Homologar**. A oferta fica travada.

Figura: Coordenação — alocação com disponibilidade do docente

![Alocar docente](telas/04-coord-oferta.png)

Durante a gravação, o SVAD pode exibir um aviso:

Quadro: Avisos da validação automática

| Situação | O que o sistema faz | O que você faz |
|---|---|---|
| Choque com oferta **homologada** de outro curso | Recusa a alteração | Escolha outro horário ou peça reabertura à Gestão |
| Mesma disciplina e mesmo horário de outra turma do **seu** curso | Pergunta se as turmas estarão juntas (unificação) | Confirme a unificação ou mude o horário |
| Horário **fora da disponibilidade** declarada pelo docente | Pede confirmação | Confirme apenas se combinou com o docente |
| Choque com oferta **não homologada** de outro curso | Grava e abre um **conflito**, avisando as coordenações e o docente | Resolva o conflito (seção 3.5) |

### 3.4 Lista de conflitos

O menu **Conflitos** mostra os choques de horário que envolvem o seu curso, com o docente, o horário e os cursos envolvidos. Clique em **Resolver** para abrir o detalhe.

Figura: Coordenação — conflitos de horário

![Conflitos](telas/05-coord-conflitos.png)

### 3.5 Resolver um conflito com as sugestões da IA

O detalhe do conflito mostra, à esquerda, as aulas envolvidas e as coordenações responsáveis. À direita, o painel **Sugestões de horário (IA)** apresenta até três horários em que o docente está disponível e a turma está livre, **sem gerar novos choques**, ordenados pela pontuação de adequação.

1. Leia o motivo de cada sugestão (ex.: "mesmo dia", "docente disponível", "turma livre").
2. Clique em **Aplicar** na sugestão escolhida. A aula muda de horário e o conflito é resolvido para todos os envolvidos.
3. Se nenhuma servir, use **Alterar manualmente** para voltar à oferta.

A IA apenas recomenda: a decisão é sempre da coordenação.

Figura: Coordenação — conflito com sugestões da IA

![Conflito e sugestões da IA](telas/06-coord-conflito-ia.png)

### 3.6 Docentes: cadastro e vínculo por CPF

1. No menu **Docentes**, digite o **CPF** e clique em **Buscar**.
2. Se o CPF for novo, preencha nome e e-mail: o sistema gera a matrícula (`DOC-000123`) e vincula o docente ao seu curso.
3. Se o docente já existir (cadastrado por outra coordenação), aparece "Docente já cadastrado" com o **vínculo rápido**: confirme para vinculá-lo ao seu curso, sem duplicar o cadastro.

Para coordenadores, o CPF aparece **mascarado** (LGPD). CPFs inválidos são recusados.

Figura: Coordenação — docentes vinculados ao curso

![Docentes](telas/07-coord-docentes.png)

### 3.7 Solicitações fora do prazo

Depois do prazo de disponibilidade, os professores não alteram mais os próprios horários: eles enviam uma **solicitação** com justificativa. No menu **Solicitações**, veja os horários a incluir (+) e a remover (–) e clique em **Aprovar** ou **Recusar**. Ao aprovar, a disponibilidade do professor é atualizada.

Figura: Coordenação — solicitações fora do prazo

![Solicitações](telas/08-coord-solicitacoes.png)

## 4. Professor(a)

### 4.1 Declarar disponibilidade

1. Entre com a sua conta: a tela **Minha disponibilidade** abre automaticamente.
2. Clique nos horários para marcar (**disponível**) ou desmarcar. As alterações são salvas automaticamente.
3. Horários já ocupados por um curso aparecem com a sigla do curso e não podem ser desmarcados.
4. O prazo para alterações aparece no canto superior direito. Depois dele, use **Solicitar alteração**, informe os horários e a justificativa; a coordenação decide.

Figura: Professor(a) — disponibilidade semanal

![Disponibilidade](telas/09-prof-disponibilidade.png)

### 4.2 Minha agenda

Mostra todas as aulas em que você foi alocado(a) no semestre, em qualquer curso, com o status de cada oferta. Se alguma estiver **Em Conflito**, um aviso informa que as coordenações já foram notificadas: não é preciso fazer nada.

Figura: Professor(a) — agenda do semestre

![Agenda](telas/10-prof-agenda.png)

## 5. Secretaria Acadêmica

### 5.1 Consultar e exportar ofertas homologadas

1. Escolha o curso na lista do canto superior direito. Só aparecem ofertas **homologadas**.
2. Cada consulta é **registrada** (aviso "Acesso registrado"), assim como as exportações.
3. Use **CSV** ou **Exportar XLSX** para baixar a grade e lançá-la no sistema acadêmico oficial.
4. Se encontrar um dado errado (docente, CPF, horário), clique em **Apontar divergência**, descreva o problema e confirme: a oferta volta para **Rascunho**, a coordenação é avisada e a devolução aparece no dashboard da Gestão.

Figura: Secretaria — ofertas homologadas

![Ofertas homologadas](telas/11-sec-homologadas.png)

### 5.2 Docentes e inativação

O menu **Docentes** lista todos os docentes com matrícula, CPF completo (visível só para a Secretaria), cursos e situação. Busque por nome, CPF ou matrícula. Quando o RH comunicar um desligamento, clique em **Inativar** e confirme: as aulas do docente ficam sem docente para a coordenação realocar, e ele deixa de aparecer nas alocações.

Figura: Secretaria — docentes e inativação

![Docentes da Secretaria](telas/12-sec-docentes.png)

## 6. Gestão Acadêmica

### 6.1 Dashboard

Mostra o andamento da alocação no semestre: total de ofertas, percentual homologado, conflitos abertos e devoluções da Secretaria. A tabela **Progresso por curso** prioriza os cursos mais atrasados (Não Iniciado, depois Rascunho, depois Em Conflito). Clique no nome do curso para ver as ofertas.

Figura: Gestão — dashboard de andamento

![Dashboard](telas/13-gest-dashboard.png)

### 6.2 Ofertas do curso e reabertura

Lista as ofertas do curso com aulas e status. Ofertas homologadas só podem ser alteradas por **reabertura**:

1. Clique em **Reabrir** na oferta homologada.
2. Informe o **número do chamado** (ex.: `CH-2027-0042`).
3. Clique em **Reabrir oferta**. A oferta volta para **Rascunho**, sai do painel da Secretaria até ser homologada de novo, e a transição fica registrada na auditoria com o chamado.

Figura: Gestão — ofertas do curso com reabertura

![Ofertas do curso](telas/14-gest-ofertas-curso.png)

### 6.3 Semestre e prazos

Defina o início e o fim das aulas, o **prazo de disponibilidade** dos professores e o **prazo de alocação** das coordenações e clique em **Salvar prazos**. A linha do tempo ao lado resume as etapas do semestre. Os prazos valem para todos os cursos.

Figura: Gestão — semestre e prazos

![Semestre e prazos](telas/15-gest-semestre.png)

### 6.4 Auditoria

Três abas, filtráveis por curso e período: **Transições de status** (quem mudou cada oferta, quando e por quê), **Acessos da Secretaria** e **Alterações cadastrais**. Os registros são somente-inclusão: ninguém, nem a Gestão, consegue editá-los ou excluí-los.

Figura: Gestão — auditoria

![Auditoria](telas/16-gest-auditoria.png)

### 6.5 Importação do sistema acadêmico

1. Clique em **Baixar modelo CSV** para ver o formato esperado.
2. Arraste o arquivo **CSV** ou **XLSX** (até 10 MB) para a área de envio, ou clique para selecioná-lo.
3. O resultado mostra as ofertas criadas e as linhas rejeitadas, com o motivo de cada rejeição.

A chave é o código da disciplina: reimportar o mesmo arquivo atualiza os dados sem duplicar ofertas. As ofertas novas entram como **Não Iniciado**.

Figura: Gestão — importação de cursos, disciplinas e ofertas

![Importação](telas/17-gest-importacao.png)

## 7. Fluxo completo do semestre

Quadro: Fluxo de uso ao longo do semestre

| Etapa | Quem | Onde no SVAD |
|---|---|---|
| 1. Importar cursos, disciplinas e ofertas | Gestão | Importação (6.5) |
| 2. Definir prazos | Gestão | Semestre e prazos (6.3) |
| 3. Declarar disponibilidade | Professores | Minha disponibilidade (4.1) |
| 4. Cadastrar/vincular docentes e alocar | Coordenação | Docentes (3.6) e Grade (3.1, 3.3) |
| 5. Resolver conflitos | Coordenação | Conflitos (3.5) |
| 6. Homologar | Coordenação | Oferta ou Homologar prontas (3.1, 3.3) |
| 7. Acompanhar e cobrar atrasos | Gestão | Dashboard (6.1) |
| 8. Consultar, exportar e lançar no sistema oficial | Secretaria | Ofertas homologadas (5.1) |
| 9. Corrigir divergências | Secretaria → Coordenação | Apontar divergência (5.1) e Grade (3.1) |

### 7.1 Roteiro rápido para avaliação

1. Entre como **Marina** (coordenação) → **Conflitos** → **Resolver** no conflito da Ana Lima → **Aplicar** uma sugestão da IA.
2. Saia e entre como **Ana** (professora): veja a notificação no sino e a agenda sem conflito.
3. Entre como **Helena** (gestão): veja o dashboard atualizado e a transição na **Auditoria**.
4. Entre como **Carlos** (secretaria): consulte um curso, exporte o XLSX e confira o registro do acesso.

## 8. Dúvidas frequentes

Quadro: Dúvidas frequentes

| Pergunta | Resposta |
|---|---|
| A página demorou para abrir. | No plano gratuito o servidor dorme após 15 minutos sem uso. Aguarde cerca de 1 minuto no primeiro acesso |
| Não consigo homologar a oferta. | Verifique se todas as aulas têm docente, dia e horário e se não há conflito. A Central de pendências indica o que falta |
| Não consigo editar uma oferta. | Ela está homologada (travada). Peça à Gestão a reabertura, com número de chamado |
| O docente não aparece na lista de alocação. | Ele precisa estar ativo e vinculado ao seu curso. Use Docentes → Buscar CPF → vínculo rápido |
| O professor perdeu o prazo de disponibilidade. | Ele envia uma solicitação pela tela de disponibilidade e a coordenação aprova em Solicitações |
| Os dados de demonstração mudaram. | O ambiente é compartilhado por quem estiver avaliando. O cenário pode ser recriado pela equipe (README, seção Manutenção) |

## 9. Aplicação da Inteligência Artificial neste artefato

A IA (Claude Code) redigiu este manual a partir das telas reais do sistema implantado localmente, das histórias de usuário (Macro Entrega 1) e dos protótipos (Macro Entrega 2). As capturas foram geradas por um script (`tools/capturar_telas.mjs`) que entra com cada conta de demonstração. A equipe conferiu cada passo descrito no próprio sistema e ajustou a linguagem para o usuário final, sem termos técnicos.
