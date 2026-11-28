# Product Backlog Priorizado

## 1. Método de priorização

Os itens foram priorizados com **MoSCoW**:

- **Must have:** sem isso o MVP não resolve o problema (choques chegando à Secretaria);
- **Should have:** agrega muito valor, mas o MVP funciona sem ele;
- **Could have:** desejável se sobrar capacidade;
- **Won't have (agora):** fica para depois do MVP.

Dentro de cada categoria, a ordem segue **dependência técnica** (o que precisa existir antes) e **valor para o usuário**. O esforço está estimado em *story points* (Fibonacci: 1, 2, 3, 5, 8, 13).

## 2. Backlog

| Ordem | ID | Item | Módulo | História | MoSCoW | Pontos |
|---|---|---|---|---|---|---|
| 1 | PB-01 | Importação inicial de cursos, disciplinas e ofertas (chave: código da disciplina) | Infra / Setup | US-12 | **Must** | 5 |
| 2 | PB-02 | Cadastro único e vínculo de docentes por CPF com ID automático | Gestão Docente | US-01 | **Must** | 5 |
| 3 | PB-03 | Motor de validação de conflitos em tempo real | Core | US-02 | **Must** | 8 |
| 4 | PB-04 | Máquina de estados, cores de status e homologação | Core / UI | US-09 | **Must** | 5 |
| 5 | PB-05 | Modal e registro de unificação de turmas do mesmo curso | Coordenação | US-02 | **Must** | 3 |
| 6 | PB-06 | Autosave e navegação livre sem bloqueio | Usabilidade | US-03 | **Must** | 3 |
| 7 | PB-07 | Central flutuante global de pendências e notificações | Usabilidade | US-03 | **Must** | 5 |
| 8 | PB-11 | Painel do Professor: disponibilidade, solicitações e agenda | Professor | US-04, US-08 | **Must** | 8 |
| 9 | PB-08 | Painel da Secretaria por curso, com filtro de homologados e exportação | Secretaria | US-10 | **Must** | 5 |
| 10 | PB-09 | Log automático e imutável de acessos e exportações da Secretaria | Auditoria | US-10 | **Must** | 3 |
| 11 | PB-10 | Devolução por divergência cadastral, com retorno a Rascunho | Secretaria | US-05 | **Must** | 3 |
| 12 | PB-13 | Inativação de docentes desligados | Secretaria | US-06 | **Must** | 2 |
| 13 | PB-12 | Painel da Gestão: dashboard priorizado, semestre/prazos, auditoria | Gestão | US-11, US-13 | **Must** | 8 |
| 14 | PB-17 | Autenticação e controle de acesso por papel (RBAC) | Segurança | todas | **Must** | 5 |
| 15 | PB-14 | Sugestão de horários vagos via IA (RF-019) | IA | US-07 | **Should** | 8 |
| 16 | PB-15 | Rotina assíncrona de verificação de concorrência | Resiliência | US-02 | **Should** | 5 |
| 17 | PB-18 | Notificações por e-mail, além das notificações no sistema | Notificação | US-02, US-05 | **Could** | 3 |
| 18 | PB-19 | Reabertura de oferta homologada com número de chamado | Gestão | US-09 | **Could** | 2 |
| 19 | PB-16 | Alertas preditivos de risco de prazo via IA | IA | — | *Won't (pós-MVP)* | — |
| 20 | PB-20 | Alocação de salas e recursos físicos | Expansão | — | *Won't (pós-MVP)* | — |

**Total do MVP:** 68 pontos (Must) + 13 pontos (Should) = **81 pontos**.

## 3. Definição do MVP

O MVP corresponde aos itens **Must** mais os **Should** PB-14 e PB-15. A IA (PB-14) fica como Should porque o problema central, impedir choques, é resolvido pelo PB-03; a IA acelera a **resolução** dos conflitos.

## 4. Plano de releases (proposta)

| Release | Itens | Resultado entregue |
|---|---|---|
| R1: Base | PB-17, PB-01, PB-02, PB-04 | Usuários, ofertas importadas, docentes cadastrados, status funcionando |
| R2: Núcleo de alocação | PB-03, PB-05, PB-06, PB-07, PB-11 | Coordenador monta grade com validação; professor declara disponibilidade |
| R3: Secretaria e Gestão | PB-08, PB-09, PB-10, PB-13, PB-12 | Fluxo completo até a Secretaria, com auditoria |
| R4: Inteligência e resiliência | PB-14, PB-15, (PB-18, PB-19) | Sugestões de IA e proteção contra concorrência |

## 5. Definition of Ready (DoR) e Definition of Done (DoD)

**Um item está pronto para entrar na sprint quando:** tem história com critérios de aceitação em BDD, foi estimado, tem dependências resolvidas e protótipo de tela (se tiver interface).

**Um item está concluído quando:** o código foi revisado em Pull Request, os testes automatizados dos critérios de aceitação passam no CI, a regra de acesso (RBAC) foi verificada, a documentação foi atualizada e a demonstração foi aceita pelo Product Owner (Gerente de Projeto).

## 6. Aplicação da Inteligência Artificial neste artefato

| Etapa | Uso da IA | Revisão crítica da equipe |
|---|---|---|
| Decomposição | Quebrar os módulos em itens de backlog do tamanho de uma sprint | Juntamos itens muito pequenos (ex.: filtro e exportação da Secretaria em PB-08) |
| Lacunas | Verificar itens faltantes em relação aos RFs | Incluímos PB-17 (autenticação/RBAC), que estava implícito, e PB-19 (reabertura) |
| Estimativa | Sugerir story points iniciais | A equipe recalibrou pelo próprio conhecimento da stack; a IA tendia a subestimar integração e testes |
