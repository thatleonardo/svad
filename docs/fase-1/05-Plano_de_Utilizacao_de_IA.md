# Plano de Utilização de Inteligência Artificial

## 1. Visão geral

A IA aparece no SVAD em duas frentes, tratadas separadamente neste plano:

1. **IA no processo de desenvolvimento:** ferramentas que a equipe usa para elicitar requisitos, modelar, prototipar, programar, testar e documentar (seções 2 a 4);
2. **IA no produto:** a funcionalidade de sugestão de horários entregue aos coordenadores (seção 5).

Em ambas vale o mesmo princípio: **a IA propõe, a equipe decide**. Todo resultado gerado por IA passa por revisão humana antes de entrar num artefato ou no código.

## 2. Ferramentas de IA selecionadas

| Ferramenta | Tipo | Uso principal no projeto | Fases |
|---|---|---|---|
| **Claude (Anthropic): chat e Claude Code** | Assistente de LLM e agente de código | Redação e revisão de artefatos, análise de consistência de requisitos, modelagem (diagramas em Mermaid), protótipos de interface, geração e revisão de código e testes | 1 a 4 |
| **GitHub Copilot** | Autocompletar de código na IDE | Produtividade na implementação (boilerplate, testes unitários) | 3 e 4 |
| **Miro AI** | IA integrada ao quadro colaborativo | Agrupamento de ideias e resumo de brainstorming no quadro do projeto | 1 e 2 |
| **Mermaid (diagramas como código)** | Linguagem de diagramas | Formato em que a IA gera os diagramas, que ficam versionados e revisáveis no Git | 2 |

> Critérios de escolha: disponibilidade gratuita ou educacional, qualidade em português, capacidade de trabalhar com código e documentos longos e possibilidade de gerar saídas versionáveis (Markdown, Mermaid, código).

## 3. Como a IA será usada em cada fase

| Fase | Atividades com apoio de IA | Responsável pela revisão |
|---|---|---|
| **1. Concepção e requisitos** | Estruturar o problema; gerar perguntas de elicitação; sugerir RNs, RFs e RNFs; achar contradições e lacunas; escrever histórias e critérios BDD; decompor o backlog | Responsável por requisitos |
| **2. Arquitetura e prototipação** | Comparar estilos arquiteturais; gerar diagramas (casos de uso, componentes, classes, sequência, ER); gerar DDL do banco; gerar protótipos das telas | Responsáveis por arquitetura e UX |
| **3. Implementação** | Gerar esqueleto do código, CRUDs e testes; explicar erros; revisar Pull Requests | Toda a equipe, com revisão cruzada no PR |
| **4. Testes e entrega** | Gerar casos de teste a partir dos critérios BDD; testes de carga; documentação final | Responsável pela gestão do projeto |

## 4. Governança e uso responsável

### 4.1 Regras da equipe

1. **Revisão obrigatória:** nenhum texto ou código gerado por IA entra sem revisão de pelo menos um integrante que não o gerou.
2. **Sem dados pessoais reais:** nunca colar CPF, e-mail ou nomes reais de professores em ferramentas de IA. Usar dados fictícios.
3. **Registro:** cada artefato tem uma seção "Aplicação da Inteligência Artificial" dizendo o que foi gerado, o que foi aceito e o que foi rejeitado.
4. **Verificação técnica:** código gerado só é aceito com testes passando e entendimento do autor do PR (quem abre o PR precisa saber explicar o código).
5. **Avaliação crítica:** sugestões são avaliadas por **escalabilidade, segurança, manutenibilidade e complexidade** antes de serem adotadas.

### 4.2 Riscos e mitigação

| Risco | Exemplo | Mitigação |
|---|---|---|
| Alucinação | IA cita uma biblioteca ou API que não existe | Conferir na documentação oficial; testes automatizados |
| Inconsistência entre artefatos | Diagrama com entidade que não existe no modelo de dados | Usar os mesmos códigos (RN, RF, US, PB) em todos os artefatos; revisão cruzada |
| Excesso de complexidade | IA sugere microsserviços para um MVP acadêmico | Critério explícito de complexidade adequada ao tamanho da equipe |
| Vazamento de dados | Dados reais enviados a serviço externo | Regra 2 e dados fictícios em todos os exemplos |
| Dependência excessiva | Integrante não entende o código que entregou | Regra 4 e revisão em PR |

## 5. IA no produto: Motor de Sugestão de Horários (IA 1)

### 5.1 Requisito atendido
**RF-019 / PB-14 / US-07:** sugerir de 2 a 3 horários alternativos quando uma alocação gera conflito.

### 5.2 Funcionamento

1. **Gatilho:** uma alocação resulta em conflito (RN-002) ou fica fora da disponibilidade declarada do docente (RN-015).
2. **Entradas:** disponibilidade declarada pelo professor; alocações que ele já tem em todos os cursos; horários livres da turma no curso em edição; restrições do semestre.
3. **Geração de candidatos:** o motor lista todos os horários que **não** criam nenhum novo choque (restrições obrigatórias). Essa etapa é determinística: uma sugestão nunca gera conflito.
4. **Ranqueamento preditivo:** os candidatos recebem uma pontuação por critérios como proximidade do horário original, mesmo turno, menos "janelas" na agenda do professor e histórico de sugestões aceitas pelos coordenadores. As 2 ou 3 melhores são exibidas.
5. **Saída:** um card com as sugestões, por exemplo *"Terça-feira, 19:00–20:40: professor disponível e horário livre na turma"*, aplicável com 1 clique.
6. **Aprendizado:** sugestões aceitas ou recusadas são registradas para recalibrar os pesos do ranqueamento ao longo dos semestres.

### 5.3 Diretrizes

- **Privacidade (LGPD):** o motor usa apenas identificadores internos (ID do docente, códigos de oferta, horários). CPF, nome e e-mail não entram no processamento.
- **Transparência:** cada sugestão mostra o motivo de ter sido escolhida.
- **Autonomia:** a IA é **apenas recomendatória**; a decisão é sempre do coordenador.

### 5.4 Evolução após o MVP

- **IA 2: Alertas preditivos de risco de prazo (PB-16):** a partir do ritmo diário de preenchimento de cada curso, projetar se o prazo de alocação será cumprido e avisar a Gestão com antecedência.

## 6. Aplicação da Inteligência Artificial neste artefato

| Etapa | Uso da IA | Revisão crítica da equipe |
|---|---|---|
| Escopo do plano | Diferenciar "IA no desenvolvimento" de "IA no produto" | A versão anterior só tratava da IA no produto; a equipe incluiu as ferramentas usadas no desenvolvimento, que o enunciado exige |
| Motor de sugestão | Comparar abordagens (LLM generativo × busca com restrições × aprendizado de máquina) | Escolhemos geração determinística + ranqueamento, porque um LLM poderia sugerir horários que geram novo choque (alucinação) e exigiria enviar dados a terceiros |
