# Registro de utilização de IA (diário)

Base para os artefatos **Registro_de_Utilização_da_IA.pdf** (Macro Entrega 3) e
**Relatório_de_Utilização_de_IA.pdf** (Macro Entrega 4). Registrar aqui, a cada sessão relevante:
data, ferramenta, objetivo, prompt (resumido), o que a IA gerou, o que foi aceito, rejeitado ou ajustado e por quê.

| Data | Ferramenta | Objetivo | Prompt (resumo) | Resultado | Intervenção humana / decisão |
|---|---|---|---|---|---|
| 08/11/2026 | Claude Code | Analisar o enunciado da Fase 2 e planejar os artefatos | Enunciado da Fase 2 (imagem) + pedido de análise e plano de produção | Plano dos 5 artefatos e ordem de produção | Equipe aprovou o plano e pediu a revisão da Fase 1 |
| 08/11/2026 | Claude Code | Revisar a Fase 1 frente ao enunciado | Enunciado da Fase 1 + 5 Markdown originais | Lacunas: RNFs, ferramentas de IA do desenvolvimento, tecnologias, histórias | Lacunas corrigidas; interpretação da RN-002 decidida pela equipe |
| 08/11/2026 | Claude Code | Arquitetura, diagramas, modelo de dados, protótipos e estrutura do repositório | Requisitos da Fase 1 + enunciado da Fase 2 | Documentos em Markdown/Mermaid, DDL, protótipo HTML, esqueleto do repositório | Rejeitados: microsserviços, LLM no motor de sugestão, slots fixos, CPF como PK (ver seção de IA de cada artefato) |
| 08/11/2026 | Claude Code | Layout acadêmico e ajustes finais das Fases 1 e 2 | Padronização dos PDFs no formato acadêmico (ABNT) + pedidos de remoção (referências, fonte, protótipo HTML, URL do GitHub) | Gerador de PDF ABNT-like; PDFs regerados | Equipe definiu cada remoção; gerador passou a esperar o Edge terminar de gravar |
| 28/11/2026 | Claude Code | Planejar a Fase 3 | Enunciado das Fases 3 e 4 + criar repositório e documentos, levantando dúvidas com opções antes do escopo | Perguntas com opções e escopo por releases | Docker, MVP completo |
| 28/11/2026 | Claude Code | Implementar R1–R4 e front-end | Escopo aprovado + Documento de Arquitetura | API NestJS (12 módulos), worker, web React (18 telas) | Visual refinado; roteiros de verificação revelaram DEF-01 a DEF-05 |
| 28/11/2026 | Claude Code | Testes e qualidade | Plano de testes a partir dos critérios BDD | 69 testes automatizados, CI com job Docker | DEF-06 a DEF-08 encontrados ao repetir as suítes; hipótese errada da IA descartada (ver Registro) |
| 28/11/2026 | Claude Code | Fechar lacunas da Fase 3 | Conferência da Fase 3 contra o enunciado e o backlog para listar pendências + aprovação | Reabertura na Gestão (RF-023), CT-20, teste manual de todas as telas | Equipe dispensou e-mail (Could); DEF-10 a DEF-12 encontrados e corrigidos |
| 08/12/2026 | Claude Code | Planejar a Fase 4 | Enunciado da Fase 4 + repositório das Fases 1–3: entender o estado, produzir os artefatos e preparar a implantação, seguindo os padrões de commit e documentos e levantando dúvidas com opções | Leitura do repositório; perguntas sobre hospedagem, slides, publicação e pendências | Render em serviço único (Vercel descartada: WebSocket, fila e cookie `SameSite`), slides em HTML, push com tag `v4.0`, carga e verificação enxutas |
| 08/12/2026 | Claude Code | Implantação | Adaptar o sistema ao Render e verificar sem Docker local | API servindo o front, `Dockerfile` e `render.yaml`, script de fumaça e carga, job `implantacao` no CI | Dependência circular e erro de tipos corrigidos; DEF-13 (`HEAD`) encontrado e corrigido |
| 08/12/2026 | Claude Code | Documentação final | README só com o que mudou; Manual do Usuário com telas reais; Relatório de IA consolidando as fases | README, manual, relatório, plano de testes (seção 10), capturas por script | Equipe restringiu o README a acréscimos; capturas com o perfil errado detectadas na conferência e refeitas |
| 08/12/2026 | Claude Code | Apresentação | Slides em HTML para a apresentação em sala | Apresentação navegável + PDF | Conteúdo revisado pela equipe |
