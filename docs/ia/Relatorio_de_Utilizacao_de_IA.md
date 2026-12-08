# Relatório de Utilização da Inteligência Artificial

## 1. Introdução

Este relatório analisa o uso de ferramentas de Inteligência Artificial em **todo o ciclo de desenvolvimento do SVAD**, da concepção (Macro Entrega 1) à implantação e apresentação (Macro Entrega 4). Ele consolida o Registro de Utilização da IA da Macro Entrega 3, que detalha a implementação, e acrescenta o trabalho da Macro Entrega 4.

Para cada fase estão descritas as ferramentas usadas, as principais contribuições, as dificuldades e limitações encontradas e as intervenções humanas necessárias. A seção 7 avalia criticamente o uso da IA em relação ao Plano de Utilização de IA definido na Macro Entrega 1.

### 1.1 Ferramentas: previstas × utilizadas

| Ferramenta | Previsão no Plano (Fase 1) | Uso efetivo |
|---|---|---|
| **Claude (Anthropic)** — chat e **Claude Code** (agente com acesso ao terminal, aos arquivos e a um navegador embutido) | Fases 1 a 4: artefatos, modelagem, protótipos, código e testes | **Usado em todas as fases.** Ferramenta principal: redação e revisão dos artefatos, diagramas em Mermaid, protótipos, código, testes, investigação de defeitos, testes manuais no navegador, implantação e documentação |
| **GitHub Copilot** | Fases 3 e 4: autocompletar na IDE | **Não usado.** O agente cobriu a geração de código; usar as duas ferramentas no mesmo trecho criaria duas fontes de código a revisar |
| **Miro AI** | Fases 1 e 2: agrupar ideias do brainstorming | Sem registro de uso nos diários de prompts; o quadro do Miro serviu para organizar o enunciado e as entregas |
| **Mermaid** (diagramas como código) | Fase 2 | **Usado** nas Fases 2 a 4: diagramas versionados e revisáveis no Git |
| **GitHub Actions** | Fase 3 (CI) | **Usado** como verificação automática de todo código gerado (lint, testes, build, contêineres) |
| **GitHub CLI** (`gh`) e **Render** | — | Operados pelo agente, com autorização do usuário, para publicar o repositório e implantar a aplicação |

### 1.2 Princípios seguidos

Os mesmos do Plano de Utilização de IA: **a IA propõe, a equipe decide**; nada entra sem verificação; nenhum dado pessoal real; transparência sobre o que foi gerado, aceito e rejeitado. Cada artefato do projeto tem uma seção "Aplicação da Inteligência Artificial" com essa avaliação.

## 2. Uso da IA ao longo das fases

| Fase | Atividades com IA | Principais contribuições | Intervenções humanas e decisões |
|---|---|---|---|
| **1 · Concepção e requisitos** | Revisão dos artefatos contra o enunciado, sugestão de RNs, RFs e RNFs, histórias com critérios BDD, backlog | Lacunas encontradas (RNFs, ferramentas de IA do desenvolvimento, tecnologias); critérios BDD que depois viraram casos de teste | Interpretação da RN-002 (conflito com oferta não homologada é registrado, não impedido) decidida pela equipe |
| **2 · Arquitetura e prototipação** | Comparação de estilos arquiteturais, diagramas, DDL, protótipo navegável, gerador de PDF no padrão ABNT | Monólito modular com ADRs, 7 tipos de diagrama, modelo de dados com *triggers* de auditoria, 18 telas prototipadas | **Rejeitados:** microsserviços, LLM no motor de sugestão, *slots* fixos de horário, CPF como chave primária |
| **3 · Desenvolvimento e qualidade** | Implementação por releases (R1–R4), 18 telas, testes, CI, investigação de defeitos, testes manuais no navegador | API NestJS com 12 módulos, worker, front React, 71 testes automatizados, pipeline de CI com contêineres | Escopo (MVP completo), Docker, autoria dos commits; 12 defeitos do código gerado encontrados e corrigidos (DEF-01 a DEF-12) |
| **4 · Implantação e apresentação** | Estratégia de implantação, adaptação do código, verificação do ambiente, manual, relatório, slides | Implantação em serviço único no Render, script de fumaça e carga (200 usuários), job de CI da imagem implantada, capturas automáticas das telas | Escolha da hospedagem, formato dos slides, pendências a fechar; correções de erros da IA descritas na seção 4 |

## 3. Macro Entrega 4: como a IA foi orientada

### 3.1 Prompt de abertura

O prompt da Fase 4 seguiu o mesmo padrão da Fase 3: contexto do projeto, tarefa, restrições e pedido de esclarecimento antes de executar. Em resumo:

- **Contexto:** o repositório com as Fases 1 a 3 concluídas e o enunciado da Macro Entrega 4 (imagem do quadro), além dos enunciados anteriores para referência.
- **Tarefa:** entender o que já foi feito, produzir os artefatos da Fase 4 (documentação técnica no README, Manual do Usuário, Relatório de Utilização de IA e slides da apresentação), preparar a aplicação para implantação e recomendar onde hospedá-la.
- **Restrições:** seguir os padrões já adotados de commits (Conventional Commits, Git Flow, autoria só da equipe) e de documentos (gerador de PDF no padrão ABNT); usar o Registro de IA da Fase 3 como modelo deste relatório, registrando o prompt de forma resumida.
- **Forma de trabalho:** levantar dúvidas e opções numa caixa de escolhas antes de decidir.

Durante a execução, a equipe acrescentou uma restrição: **o README já existe** e só deve receber o que mudou ou faltava, sem ser reescrito.

### 3.2 Perguntas de esclarecimento

Antes de alterar o projeto, a IA leu o repositório (código, documentos, histórico de commits) e fez quatro perguntas com opções:

| Pergunta da IA | Opções oferecidas | Decisão da equipe |
|---|---|---|
| Onde implantar? | Render com tudo num serviço · Vercel (front) + Render (API) · Render + banco no Neon | **Render, serviço único** |
| Formato dos slides? | PowerPoint · HTML no navegador | **HTML** |
| Publicar no GitHub ao final? | Push com tag `v4.0` · só commits locais | **Push e tag `v4.0`** |
| Fechar as pendências deixadas pela Fase 3 (carga, ponta a ponta)? | Versão enxuta · só o enunciado | **Versão enxuta** |

A equipe havia sugerido a Vercel. A IA explicou por que ela não serve sozinha para o SVAD, e a equipe aceitou a alternativa:

| Ponto | Vercel | Render (serviço único) |
|---|---|---|
| API NestJS com WebSocket e fila | Funções *serverless*, sem conexão persistente: o WebSocket e a verificação assíncrona não funcionam | Contêiner Docker contínuo, igual ao do `docker compose` |
| Cookie de sessão `SameSite=Strict` | Front e API em domínios diferentes: o navegador não envia o cookie e a renovação de sessão falha | Front servido pela própria API, na mesma origem |
| Banco PostgreSQL | Precisaria de outro provedor | Banco gerenciado criado pelo mesmo Blueprint (`render.yaml`) |
| Coerência com a arquitetura | — | O Documento de Arquitetura (Fase 2) já propunha Render ou Railway |

### 3.3 Decomposição

| Branch | Conteúdo |
|---|---|
| `feature/implantacao` | API servindo o front, imagem única (`Dockerfile`), Blueprint do Render, script de fumaça e carga, job de CI da imagem |
| `docs/fase-4` | README (só o que mudou), Manual do Usuário, este relatório, plano de testes, slides e PDFs |

As duas foram integradas em `develop` por merge e, ao final, em `main` com a tag `v4.0`, como define o `CONTRIBUTING.md`.

### 3.4 Registro de prompts relevantes da Fase 4

| # | Prompt (resumo) | O que a IA produziu | Intervenção humana / decisão |
|---|---|---|---|
| 1 | Prompt de abertura (seção 3.1) | Leitura do repositório e quatro perguntas com opções | Escolhas da seção 3.2 |
| 2 | (interno ao agente) Adaptar o sistema para um serviço único | `front-end.ts` (API entrega o build do React, com *fallback* da SPA), CORS pela URL pública do Render, `Dockerfile` e `render.yaml` | A IA cometeu e corrigiu dois erros (seção 4) |
| 3 | (interno ao agente) Verificar o ambiente como no Render, sem Docker local | PostgreSQL embutido, API em modo produção, script de fumaça e carga, teste no navegador | Script encontrou um erro do próprio script (rota do Swagger); defeito DEF-13 registrado |
| 3b | (interno ao agente) Investigar a falha do job `implantacao` no CI | Leitura do log: fumaça 7/7, carga com p95 de 1.716 ms; diagnóstico do modelo de carga sem pausa | Equipe aceitou separar critério (com pausa) e estresse (informativo) |
| 3c | Testar a aplicação no endereço publicado no Render | Fumaça 7/7; carga com 200 usuários reprovada (p95 16.862 ms, erros 502); sondagem com 25, 50 e 100 usuários | Capacidade do plano gratuito registrada (~25 usuários) sem afrouxar o critério |
| 4 | README existente: alterar só o que mudou | Seções novas de implantação e verificação; tabela de situação atualizada | Restrição da equipe, aplicada sem reescrever o documento |
| 5 | (interno ao agente) Capturar as telas para o manual | Script `tools/capturar_telas.mjs` (Edge controlado via DevTools Protocol) | Inspeção das imagens revelou capturas com o perfil errado (seção 4) |
| 6 | Slides da apresentação em HTML | Apresentação navegável com o problema, requisitos, arquitetura, funcionalidades, testes e resultados | Conteúdo revisado pela equipe para a apresentação |

## 4. Erros da IA na Fase 4 e como foram detectados

| Erro | O que a IA fez de errado | Como foi detectado | Correção |
|---|---|---|---|
| Dependência circular | Colocou a função de origens do CORS no `main.ts` e a importou no gateway de WebSocket. Como o `main.ts` importa o módulo que importa o gateway, a função ainda não existiria quando o decorador fosse avaliado | Revisão do código antes de executar | Função movida para `common/origens.ts` |
| Tipagem | Mudou o tipo da aplicação para `NestExpressApplication`, mas a função `configurar` devolvia o tipo genérico | `tsc --noEmit` | `configurar` passou a ser genérica |
| **DEF-13** (implantação) | O *fallback* da SPA só tratava `GET`: uma requisição `HEAD` a uma rota do React (usada por monitores de disponibilidade) recebia 404 | Teste manual com `curl -I` | `HEAD` tratado como `GET` |
| Rota errada no script | O teste de fumaça procurava o Swagger em `/api/v1/docs`; a rota real é `/api/docs` | Primeira execução do script (CT-I03 falhou) | Caminho corrigido |
| Modelo de carga irreal | O script de carga disparava os 200 usuários sem pausa entre ações (200 requisições simultâneas contínuas). Passou na máquina local, mas no CI o p95 foi 1.716 ms e o job falhou | Job `implantacao` do GitHub Actions | Critério com pausa de 1 a 3 s entre ações (CT-C01: p95 de 17 ms na escrita); o teste sem pausa virou estresse informativo (CT-C02), com o número registrado |
| Capturas com o perfil errado | O script de capturas trocava de conta abrindo `/login`, mas o cookie de renovação mantinha a sessão anterior: as telas do professor, da Secretaria e da Gestão saíram com a tela da coordenadora | Inspeção visual das imagens geradas | Cookies limpos entre contas; capturas refeitas e conferidas |

**Lição:** assim como na Fase 3, os erros só apareceram ao **executar e olhar o resultado**: compilar, rodar o script, rodar no CI, abrir as imagens. O caso da carga mostra outro risco: um teste que passa só na máquina do desenvolvedor. A correção não foi afrouxar o limite, e sim modelar o uso real e manter o resultado do estresse registrado. O erro das capturas é o mais instrutivo: o script terminava com "[ok]" em todas as telas, e só a conferência humana das imagens mostrou que o conteúdo estava errado.

## 5. Principais contribuições da IA no projeto

| Contribuição | Evidência |
|---|---|
| Rastreabilidade entre artefatos | Os mesmos códigos (RN, RF, RNF, US, PB, CT, DEF) aparecem nos requisitos, na arquitetura, no código, nos testes e nos commits |
| Velocidade de implementação | MVP completo (Must + Should) em uma etapa de desenvolvimento, com 87 commits até a Fase 3 |
| Testes a partir dos critérios BDD | 71 testes automatizados; cada critério BDD tem ao menos um caso de teste |
| Investigação de defeitos | Bisseção e instrumentação encontraram causas que não eram óbvias (DEF-06, DEF-08) |
| Testes manuais no navegador | O agente operou o navegador embutido com as contas de demonstração e encontrou DEF-05, DEF-10, DEF-11 e DEF-12 |
| Implantação | Diagnóstico das limitações da Vercel para esta arquitetura, adaptação para serviço único e verificação reproduzível (fumaça + carga) |
| Documentação | Pipeline Markdown + Mermaid → PDF no padrão ABNT, reaproveitado nas quatro fases; capturas de tela geradas por script |
| IA no produto | Motor de sugestão determinístico (ADR-06): nunca sugere horário que gere novo choque, explica o motivo e não envia dados pessoais a terceiros |

## 6. Dificuldades, limitações e intervenções humanas

### 6.1 Dificuldades e limitações

| Dificuldade | Impacto | Como foi contornada |
|---|---|---|
| Hipóteses erradas da IA | Na Fase 3, duas tentativas de correção do DEF-06 não resolveram o problema e geraram código desnecessário | Investigação com instrumentação; o código da hipótese errada foi descartado |
| Ambiente sem Docker/WSL | Os contêineres não podiam ser testados na máquina de desenvolvimento | PostgreSQL embutido nos testes locais; contêineres validados no CI (jobs `docker` e `implantacao`) |
| Saída "verde" que não prova o resultado | Scripts e testes podem passar com conteúdo errado (capturas da Fase 4) | Conferência humana das saídas visuais |
| Contexto limitado entre sessões | Uma sessão nova não lembra decisões anteriores | Arquivos de contexto em `.claude/` e o diário `docs/ia/registro-de-prompts.md` |
| Plano gratuito de hospedagem | O serviço dorme após 15 min; o banco gratuito expira em 30 dias; com 0,1 CPU, sustenta cerca de 25 usuários simultâneos dentro do RNF-001 (200 usuários: p95 16.862 ms e erros 502) | Limitação documentada no README, no manual e no `TestCasePlan.md`; o RNF-011 foi comprovado com a mesma imagem no CI e exige um plano com CPU dedicada em produção |
| Tendência a fazer mais do que o pedido | Na Fase 4 a IA propôs reescrever o README | A equipe limitou a mudança ao que faltava |

### 6.2 Intervenções humanas necessárias

- **Decisões de escopo e de produto:** interpretação da RN-002, MVP completo, dispensa do e-mail (Could), pendências da Fase 4 a fechar.
- **Decisões de arquitetura e infraestrutura:** rejeição de microsserviços e de LLM no motor de sugestão; escolha do Render em vez da Vercel; Docker como forma de avaliação local.
- **Decisões sobre publicação:** repositório público, autoria dos commits, push e tags.
- **Revisão das saídas:** telas conferidas no navegador, capturas conferidas uma a uma, documentos revisados antes da geração dos PDFs.
- **Restrições de forma:** padrões ABNT, nomes exatos dos arquivos de entrega, README sem reescrita.

## 7. Avaliação crítica em relação ao Plano de Utilização de IA

| Regra do Plano (Fase 1) | Situação | Observação |
|---|---|---|
| Sem dados pessoais reais | **Cumprida** | Seed, testes, capturas e slides usam apenas dados fictícios (CPFs gerados pelo algoritmo de dígitos verificadores) |
| Registro em cada artefato | **Cumprida** | Todos os artefatos têm a seção "Aplicação da Inteligência Artificial"; diário de prompts mantido |
| Código aceito só com testes passando e entendimento do autor | **Cumprida** | CI obrigatório; 71 testes automatizados, fumaça e carga; cada defeito tem teste de regressão |
| Avaliação por escalabilidade, segurança, manutenibilidade e complexidade | **Cumprida** | Exemplos: microsserviços rejeitados (complexidade), CPF mascarado inclusive em erros (segurança), serviço único no Render (complexidade × requisitos) |

**Balanço.** A IA foi decisiva para entregar um MVP completo, testado e implantado com uma equipe de duas pessoas. O ganho maior não foi só gerar código, mas **manter a coerência** entre dezenas de requisitos, documentos, testes e commits. Por outro lado, todos os defeitos relevantes vieram do código gerado e só foram encontrados ao executar o sistema. O uso responsável dependeu de três práticas: pedir perguntas e um plano antes de executar, exigir verificação objetiva (testes, CI, navegador) e conferir as saídas, inclusive as que pareciam corretas.

**O que faríamos diferente:** escrever os testes ponta a ponta no navegador junto com as telas, e não depois.

## 8. Resultados da Macro Entrega 4

| Item exigido | Onde está |
|---|---|
| Aplicação implantada | {{APP_URL}} (Render, Blueprint `render.yaml`) |
| Documentação técnica | `README.md`: instalação, configuração, execução, implantação e manutenção |
| Manual do Usuário | `Manual_do_Usuário.pdf` (raiz do repositório e `entregas/fase-4`) |
| Relatório de Utilização de IA | Este documento: `Relatório_de_Utilização_de_IA.pdf` |
| Apresentação final | `entregas/fase-4/apresentacao` (HTML) e PDF |
| Validação da solução implantada | Fumaça (CT-I01 a CT-I07) e carga com 200 usuários simultâneos (CT-C01: p95 de 17 ms na gravação; estresse sem pausa, CT-C02: p95 de 609 ms) no ambiente local de produção e no CI; no Render gratuito, fumaça 7/7 e carga aprovada com 25 usuários (p95 499 ms), limite do plano; resultados no `TestCasePlan.md`, seção 10 |

## 9. Aplicação da Inteligência Artificial neste artefato

Este relatório foi redigido pela IA a partir do histórico real das sessões (prompts, saídas de terminal, commits e defeitos), do Registro de IA da Fase 3 e do Plano de Utilização de IA da Fase 1. As decisões e a avaliação crítica (seção 7) foram revisadas pela equipe.
