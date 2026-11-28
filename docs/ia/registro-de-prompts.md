# Registro de utilização de IA (diário)

Base para os artefatos **Registro_de_Utilização_da_IA.pdf** (Macro Entrega 3) e
**Relatório_de_Utilização_de_IA.pdf** (Macro Entrega 4). Registrar aqui, a cada sessão relevante:
data, ferramenta, objetivo, prompt (resumido), o que a IA gerou, o que foi aceito, rejeitado ou ajustado e por quê.

| Data | Ferramenta | Objetivo | Prompt (resumo) | Resultado | Intervenção humana / decisão |
|---|---|---|---|---|---|
| 08/11/2026 | Claude Code | Analisar o enunciado da Fase 2 e planejar os artefatos | Foto do enunciado + "analise e diga como seguir" | Plano dos 5 artefatos e ordem de produção | Equipe aprovou o plano e pediu a revisão da Fase 1 |
| 08/11/2026 | Claude Code | Revisar a Fase 1 frente ao enunciado | Enunciado da Fase 1 + 5 Markdown originais | Lacunas: RNFs, ferramentas de IA do desenvolvimento, tecnologias, histórias | Lacunas corrigidas; interpretação da RN-002 decidida pela equipe |
| 08/11/2026 | Claude Code | Arquitetura, diagramas, modelo de dados, protótipos e estrutura do repositório | Requisitos da Fase 1 + enunciado da Fase 2 | Documentos em Markdown/Mermaid, DDL, protótipo HTML, esqueleto do repositório | Rejeitados: microsserviços, LLM no motor de sugestão, slots fixos, CPF como PK (ver seção de IA de cada artefato) |
| 08/11/2026 | Claude Code | Layout acadêmico e ajustes finais das Fases 1 e 2 | "Refine o layout… viável para uma entrega de faculdade" + pedidos de remoção (referências, fonte, protótipo HTML, URL do GitHub) | Gerador de PDF ABNT-like; PDFs regerados | Equipe definiu cada remoção; gerador passou a esperar o Edge terminar de gravar |
| 28/11/2026 | Claude Code | Planejar a Fase 3 | Enunciado das Fases 3 e 4 + "crie o repositório… monte os documentos… pergunte e dê opções" | 4 perguntas com opções e escopo por releases | Docker, MVP completo, autoria thatleonardo (noreply), commits reais |
| 28/11/2026 | Claude Code | Implementar R1–R4 e front-end | Escopo aprovado + Documento de Arquitetura | API NestJS (12 módulos), worker, web React (18 telas) | Visual refinado; roteiros de verificação revelaram DEF-01 a DEF-05 |
| 28/11/2026 | Claude Code | Testes e qualidade | Plano de testes a partir dos critérios BDD | 69 testes automatizados, CI com job Docker | DEF-06 a DEF-08 encontrados ao repetir as suítes; hipótese errada da IA descartada (ver Registro) |
