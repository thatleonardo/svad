# Protótipos de Interface

## 1. Introdução

Este artefato apresenta os protótipos de alta fidelidade das principais telas do SVAD e os fluxos de navegação entre elas. Os protótipos cobrem os quatro perfis (Coordenador, Professor, Secretaria Acadêmica e Gestão Acadêmica) e todas as funcionalidades *Must have* e *Should have* do Product Backlog.

## 2. Diretrizes de design

| Diretriz | Aplicação no SVAD | Requisito |
|---|---|---|
| Status com cor, ícone **e** texto | Componente único de status: ○ Não Iniciado, ✎ Rascunho, ⚠ Em Conflito, ✓ Homologado | RNF-002, RN-001 |
| Visibilidade do estado do sistema | Indicação "alterações salvas automaticamente", contador de pendências no sino, faixa de prazo | RF-004, heurística 1 de Nielsen |
| Prevenção de erros | Botão "Homologar" desabilitado com motivo; confirmação explícita na unificação; validação do CPF | RN-014, RN-003 |
| Reconhecer em vez de lembrar | Disponibilidade do docente exibida ao lado do formulário de alocação | RN-015 |
| Poucos cliques | Alocar = abrir oferta → escolher docente/horário → continuar; sugestão da IA aplicada com 1 clique | RNF-008, RF-019 |
| Privacidade | CPF mascarado para coordenadores (`***.456.789-**`) e completo só para a Secretaria | RNF-006 |
| Consistência | Mesmo *layout* para todos os perfis: menu lateral por perfil, barra superior com semestre, sino e usuário | — |
| Acessibilidade | Contraste AA, foco visível, rótulos em todos os campos, área de clique ≥ 32 px | RNF-002 |

Paleta: azul institucional (`#17406B`) para navegação e ações principais; cinza, amarelo, laranja e verde **reservados** aos status das ofertas; roxo reservado aos elementos de IA, para que o usuário saiba quando está diante de uma sugestão automática.

## 3. Mapa de navegação

```mermaid
flowchart LR
  L[Login] --> R{Perfil}
  R -->|Coordenador| CG[Grade do curso]
  R -->|Professor| PD[Disponibilidade]
  R -->|Secretaria| SP[Ofertas homologadas]
  R -->|Gestão| GD[Dashboard]

  CG --> CA[Alocar docente]
  CG --> CP((Central de<br/>pendências))
  CP --> CC
  CP --> CA
  CP --> CS
  CA --> CU[Modal: unificação<br/>de turmas]
  CA --> CC[Conflito +<br/>sugestões IA]
  CA --> CH[Modal: choque com<br/>oferta homologada]
  CA --> CD[Cadastro / vínculo<br/>por CPF]
  CG --> CS[Solicitações<br/>fora do prazo]
  CC -->|aplicar sugestão| CG

  PD <--> PA[Minha agenda]

  SP --> SA[Modal: apontamento<br/>cadastral]
  SP <--> SD[Docentes /<br/>inativação]

  GD <--> GS[Semestre e prazos]
  GD <--> GA[Auditoria]
  GD <--> GI[Importação]
```

## 4. Fluxo principal: alocação com conflito

```mermaid
flowchart LR
  A[Grade do curso] -->|Editar oferta| B[Alocar docente]
  B -->|Continuar| C{Validação}
  C -->|sem choque| A
  C -->|mesmo curso| D[Unificação de turmas]
  C -->|outro curso, não homologado| E[Conflito + sugestões IA]
  C -->|outro curso, homologado| F[Choque com homologada]
  D -->|Sim| A
  E -->|Aplicar sugestão| A
  F -->|Abrir chamado| G[Plataforma de chamados]
```

## 5. Telas

### 5.1 Login

Porta de entrada do sistema. À esquerda, uma breve apresentação do SVAD; à direita, o acesso por e-mail institucional e senha. O perfil é definido pela conta (RBAC), sem precisar escolher na entrada.

Figura: Tela de login

![Tela de login](prototipos/telas/login.png)

### 5.2 Coordenador: grade do curso

Tela principal do coordenador. Mostra o resumo por status, a lista de ofertas com docente, dia, horário e status, e as ações disponíveis em cada linha (editar, resolver conflito ou travada). O botão "Homologar curso" fica desabilitado enquanto houver pendências (RN-014). **Atende:** RF-003, RF-004, RF-006, RF-015 (visão do curso), RNF-002.

Figura: Coordenador — grade do curso

![Grade do curso](prototipos/telas/coord-grade.png)

### 5.3 Coordenador: central flutuante de pendências

Aberta pelo sino presente em todas as telas. Lista conflitos, rascunhos, ofertas não iniciadas e solicitações, cada uma com atalho direto para a ação. **Atende:** RF-004, RN-011, US-03.

Figura: Coordenador — central de pendências

![Central de pendências](prototipos/telas/coord-pendencias.png)

### 5.4 Coordenador: alocar docente

Formulário de alocação com a disponibilidade do professor ao lado (livre, já alocada, indisponível). A validação acontece no momento em que dia e horário são escolhidos; no exemplo, o sistema detectou choque com outra turma da mesma disciplina. **Atende:** RF-003, RN-015, US-02.

Figura: Coordenador — alocação de docente com validação em tempo real

![Alocar docente](prototipos/telas/coord-alocar.png)

### 5.5 Coordenador: unificação de turmas

Modal exibido quando o choque envolve turmas do mesmo curso e da mesma disciplina. A unificação só é gravada com confirmação explícita e fica registrada com autor e data. **Atende:** RF-005, RN-003.

Figura: Coordenador — modal de unificação de turmas

![Unificação de turmas](prototipos/telas/coord-unificacao.png)

### 5.6 Coordenador: conflito entre cursos e sugestões da IA

Exibe os cursos, ofertas e coordenações envolvidos no conflito e o card de **sugestões da IA**, com 2 a 3 horários viáveis ordenados por pontuação, cada um com o motivo da sugestão e o botão "Aplicar". **Atende:** RF-019, RF-020, RN-002, RN-012, US-07.

Figura: Coordenador — conflito entre cursos com sugestões da IA

![Conflito e sugestões IA](prototipos/telas/coord-conflito.png)

### 5.7 Coordenador: choque com oferta homologada

Quando o horário já está ocupado em oferta homologada, a alocação é recusada e o sistema orienta a abertura de chamado. **Atende:** RN-002, RN-006.

Figura: Coordenador — choque com oferta homologada

![Choque com homologada](prototipos/telas/coord-homologado.png)

### 5.8 Coordenador: cadastro e vínculo por CPF

A busca começa pelo CPF. Quando o docente já existe, o sistema avisa *"Docente já cadastrado no sistema"* e abre o vínculo rápido, com CPF mascarado. **Atende:** RF-002, RF-007, RN-008, RN-009, US-01.

Figura: Coordenador — cadastro e vínculo rápido por CPF

![Cadastro por CPF](prototipos/telas/coord-docente.png)

### 5.9 Coordenador: solicitações fora do prazo

Lista de pedidos de alteração de disponibilidade enviados pelos professores após o prazo, com justificativa e ações de aprovar ou recusar. **Atende:** RF-021, RN-005.

Figura: Coordenador — solicitações fora do prazo

![Solicitações](prototipos/telas/coord-solicitacoes.png)

### 5.10 Professor: disponibilidade

Matriz semanal em que o professor marca os horários disponíveis, com salvamento automático e o prazo em destaque. Horários já usados por algum curso aparecem identificados. **Atende:** RF-008, RF-009, RN-005, US-08.

Figura: Professor — declaração de disponibilidade

![Disponibilidade](prototipos/telas/prof-disponibilidade.png)

### 5.11 Professor: minha agenda

Lista onde e em quais cursos o professor foi alocado, com status, e alerta quando há conflito. **Atende:** RF-010, US-04.

Figura: Professor — agenda

![Agenda](prototipos/telas/prof-agenda.png)

### 5.12 Secretaria: ofertas homologadas

Somente ofertas homologadas, organizadas por curso, com exportação. Um aviso informa que o acesso foi registrado no log de auditoria. **Atende:** RF-011, RF-012, RF-022, RN-007, US-10.

Figura: Secretaria — ofertas homologadas com registro de acesso

![Painel da Secretaria](prototipos/telas/sec-painel.png)

### 5.13 Secretaria: apontamento cadastral

Registro de divergência (docente não localizado, matrícula duplicada etc.). O modal avisa que a oferta voltará para Rascunho e que coordenação e Gestão serão notificadas. **Atende:** RF-013, RN-013, US-05.

Figura: Secretaria — registro de apontamento cadastral

![Apontamento cadastral](prototipos/telas/sec-apontamento.png)

### 5.14 Secretaria: docentes e inativação

Busca de docentes com CPF completo (perfil autorizado) e ação de inativação. **Atende:** RF-014, RN-010, US-06.

Figura: Secretaria — docentes e inativação

![Docentes](prototipos/telas/sec-docentes.png)

### 5.15 Gestão: dashboard de governança

Indicadores do semestre e lista de cursos ordenada pela prioridade definida em RF-015 (Não Iniciado → Rascunho → Em Conflito), com barra de progresso por status e alertas de devolução da Secretaria. **Atende:** RF-015, RN-013, US-11.

Figura: Gestão — dashboard de governança

![Dashboard](prototipos/telas/gest-dashboard.png)

### 5.16 Gestão: semestre e prazos

Definição das datas do semestre e dos prazos de disponibilidade e de alocação, com a linha do tempo do processo. **Atende:** RF-016, RN-005.

Figura: Gestão — semestre e prazos

![Semestre e prazos](prototipos/telas/gest-semestre.png)

### 5.17 Gestão: auditoria

Histórico imutável de transições de status, acessos e exportações da Secretaria e alterações cadastrais, com filtros por curso e período. **Atende:** RF-017, RF-018, RN-007.

Figura: Gestão — auditoria

![Auditoria](prototipos/telas/gest-auditoria.png)

### 5.18 Gestão: importação inicial

Envio do arquivo exportado do sistema acadêmico principal e relatório da última importação, com as linhas rejeitadas e o motivo. **Atende:** RF-001, US-12.

Figura: Gestão — importação do sistema principal

![Importação](prototipos/telas/gest-importacao.png)

## 6. Cobertura dos requisitos pelas telas

| Requisito / história | Tela(s) |
|---|---|
| RF-001 / US-12 | 5.18 |
| RF-002, RF-007 / US-01 | 5.8 |
| RF-003, RF-005 / US-02 | 5.4, 5.5, 5.6, 5.7 |
| RF-004 / US-03 | 5.2, 5.3 |
| RF-006 / US-09 | 5.2 |
| RF-008, RF-009 / US-08 | 5.10 |
| RF-010 / US-04 | 5.11 |
| RF-011, RF-012, RF-022 / US-10 | 5.12 |
| RF-013 / US-05 | 5.13 |
| RF-014 / US-06 | 5.14 |
| RF-015, RF-016 / US-11 | 5.15, 5.16 |
| RF-017, RF-018 / US-13 | 5.17 |
| RF-019, RF-020 / US-07 | 5.6 |
| RF-021 | 5.9 |
| RF-024 | 5.1 |

## 7. Aplicação da Inteligência Artificial neste artefato

A IA (Claude) gerou os protótipos das telas a partir das histórias de usuário e do mapa de navegação. Todos os dados exibidos nas telas são **fictícios**. A equipe revisou cada tela com base nas heurísticas de Nielsen e nos requisitos:

| Sugestão da IA | Avaliação | Decisão |
|---|---|---|
| Diferenciar os status apenas por cor | Viola o RNF-002 (pessoas com daltonismo) | **Corrigida**: cor + ícone + texto em todos os status |
| Bloquear a navegação até preencher todos os campos da oferta | Contraria RN-011 (navegação livre) e atrapalha o fluxo do coordenador | **Rejeitada**: autosave em Rascunho + central de pendências |
| Aplicar automaticamente a melhor sugestão da IA | Tira a decisão do coordenador; o Plano de IA define a IA como recomendatória | **Rejeitada**: sugestões aplicadas só com clique |
| Mostrar o CPF completo em todas as telas | Exposição desnecessária de dado pessoal (LGPD) | **Corrigida**: CPF mascarado, exceto para a Secretaria |
| Cor exclusiva (roxo) para elementos de IA | Deixa claro para o usuário o que é sugestão automática (transparência) | **Aceita** |
