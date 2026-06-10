# CardumEra — Changelog
> by Eduardo CRM · powered by MiroFish

---

## [3.5.0] - 2026-06-01
### Added
- Responsividade completa (mobile/tablet/desktop)
- Header responsivo: mobile oculta tabs de layout, mostra só logo + Ajustes + status
- Sidebar vira bottom sheet deslizante em mobile com overlay e handle de arraste
- Mobile força layoutMode='bancada' como único modo disponível
- Bancada mobile: layout vertical empilhado (55% feed / 45% painel direito)
- LiveGraph e KnowledgeGraph com viewBox 360x260 em mobile, nós menores, labels fontSize 7
- Touch targets mínimos de 44px em todos os botões mobile
- Inputs com font-size 16px em mobile (evita zoom automático no iOS)
- Streaming simulado: texto das mensagens aparece progressivamente em chunks de 8 chars a cada 12ms
- Estimativa de tempo restante no header (~Xs restantes) durante o debate
- Erro granular por agente: card inline com "Tentar novamente" sem abortar simulação inteira
- Modal de confirmação antes de resetar quando status !== 'idle'
- Skeleton loaders específicos por tipo: mensagem de agente, síntese e memória
- Mini-mapa de mensagens: barra lateral com pontos coloridos por agente, clicáveis para scroll direto (visível com 6+ mensagens, oculto em mobile)
- Botão "Voltar ao topo" flutuante após scroll > 300px no feed central
- Atalhos de teclado: Ctrl+R (reset), Ctrl+E (export doc), Ctrl+K (foco no tópico), G/D/B (trocar layout), Esc (fechar modais)
- Chips de tópicos sugeridos abaixo do campo de tópico com pack recomendado pré-selecionado
- Glossário inline nas 4 ferramentas do ReportAgent com popovers explicativos
- First-time hint na Bancada (localStorage flag — exibe apenas uma vez)
- Auto-save em localStorage ao completar simulação (topic, mensagens, síntese, memória, simState) com limite de 500kb
- Banner de recuperação de sessão anterior na engine com opções "Restaurar" e "Ignorar"
- Landing page lê até 4 sessões reais do histórico local com tempo relativo ("há 2h", "ontem")
- Toast system: tipos success/error/info, auto-dismiss 3s, posição top-right, máx 3 simultâneos
- AnimatedCounter: contador animado de 0 até valor final em 600ms com easeOut
- active:scale-95 nos botões de ação primária (Initialize Swarm, Simular no Mundo, Exportar Doc)
- fadeOut/fadeIn 150ms no texto descritivo do seletor de rodadas ao mudar valor
### Changed
- text-[#9CA3AF] → text-[#6B7280] em todos os contextos informativos (contraste WCAG AA 4.6:1)
- focus-visible:ring-2 focus-visible:ring-[#1F2937] adicionado em todos os botões e inputs
- aria-label descritivo em todos os botões com ícone apenas
- role="log" aria-live="polite" no feed de mensagens do debate
- PhaseIndicator with role="status" aria-live="polite"
- prefers-reduced-motion: desativa loops de física dos grafos e streaming de texto

## [3.4.0] - 2026-06-01
### Added
- Função getAgentLens() em swarmService.ts com lentes analíticas únicas para todos os 16 agentes dos 4 packs
- Cada agente tem missão específica para rounds intermediários e round final:
  market_analyst: contradição nos dados + benchmarks externos
  trend_forecaster: projeção 2027-2029 + analogia de mercado internacional
  risk_auditor: premissa mais frágil + contra-argumento com mesma base de dados
  consumer_advocate: tensão comportamental não capturada pelos números
  (+ 12 agentes dos packs Competitivo, Estratégico e Amazônia)
- KnowledgeGraph reformulado com 3 anéis:
  centro = Síntese, anel médio = consensos e conflitos da DebateMemory,
  anel externo = agentes com cores reais de cada especialista
- Conexões entre agentes via DebateMemory:
  verde sólido com seta → consenso | laranja tracejado → conflito
- Legenda do grafo atualizada para "Rede de Agentes" com 4 tipos de aresta explicados
- KnowledgeGraph recebe memory e agents como props opcionais
### Changed
- Contexto do arquivo reposicionado como "âncora factual que enriquece sem limitar"
- Agentes obrigados a combinar dados do arquivo com benchmarks externos e casos de mercado
- Instrução Round 1 reescrita: conhecimento setorial primeiro, arquivo como evidência adicional
- Versão atualizada para v3.4 na landing page

## [3.3.2] - 2026-06-01
### Fixed
- Frases genéricas repetitivas nos agentes eliminadas (especialmente com provider Llama)
  Causa: instrução "Seja conclusivo" interpretada como convite para fechamento motivacional
  Correção: instrução reescrita com estrutura obrigatória de 2 parágrafos + regra PROIBIDO
  com exemplos explícitos das frases banidas
### Added
- Exportação .docx inclui Simulação de Mundo quando disponível:
  tabela de atores do cenário, posts agrupados por rodada com borda colorida por sentimento,
  World Report parseado em seções com mesmo estilo da síntese do debate
- Exportação JSON cobre processo completo: debate.agents, debate.messages, debate.synthesis
  + simulation.entities, simulation.posts, simulation.worldReport
- express.json limite aumentado de 2mb para 4mb no server.ts
### Changed
- exportDoc() aceita simState?: SimState como 4º parâmetro opcional
- exportJSON() aceita simState?: SimState como 2º parâmetro opcional
- simulationService.ts: parsing JSON simplificado, remove parseJSONFlexible

## [3.3.1] - 2026-05-23
### Fixed
- Chat do ReportAgent perdia foco do teclado a cada tecla digitada
  Causa: SidebarContent, RightPanel e DebateFeed declarados como componentes internos
  (const X = () => ...) e invocados como <X/> — React recriava o DOM a cada render do pai
  Correção: substituído por chamadas diretas de função {RightPanel()} garantindo
  reconciliação correta do DOM e foco preservado continuamente

## [3.3.0] - 2026-05-23
### Added
- Simulação de Mundo: novo modo pós-debate com entidades como atores sociais
- Botão "Simular no Mundo" aparece na aba Síntese após debate completar
- generateSimEntities(): gera 5 entidades do cenário usando tópico + DebateMemory como contexto
- generateSimPost(): cada entidade posta 1 mensagem curta (máx 240 chars) por rodada,
  reagindo à timeline anterior — formato estilo tweet/Instagram
- generateWorldReport(): WorldReportAgent sintetiza evolução do cenário em 6 seções
- Seletor de rodadas da simulação: 5 / 8 / 10 / 15 (padrão 8)
- Contador "N rodadas × 5 entidades = N posts" no painel de configuração
- SimPostCard: card com avatar da entidade, badge de sentimento colorido e borda lateral
- Novo arquivo src/services/simulationService.ts
- Landing page atualizada com dois botões de modalidade:
  "Debate de Especialistas" e "Simulação de Mundo"
- SimEntity, SimPost, SimState adicionados ao types.ts

## [3.2.0] - 2026-05-23
### Added
- Layout switcher no header: 3 modos de visualização (Grafo / Dividido / Bancada)
  inspirados no MiroFish — mesmo dado apresentado com diferentes focos
- Modo Grafo: canvas ocupa toda a tela com dot-grid, LiveGraph animado durante debate,
  KnowledgeGraph estático após conclusão, feed flutuante no bottom em overlay translúcido
- Modo Dividido: split 50/50 grafo + feed (modo padrão)
- Modo Bancada: split assimétrico 55/45 — feed/relatório à esquerda,
  painel de ferramentas à direita (Síntese / Grafo / Memória / Chat)
- Auto-switch de layout: idle→Dividido, debate iniciado→Grafo, completed→Bancada
- Legenda flutuante glass-like nos grafos com box-shadow suave
- Badge editorial "PREDICTION REPORT" no relatório (estilo jornalístico, sem border-radius)
- Labels "You" / "Report Agent" no chat (flat design sem bolhas coloridas)
- Sidebar with AnimatePresence — entrada/saída suave (width 0→280px em 250ms)
- Dot-grid pattern no background de todos os grafos
### Changed
- Paleta migrada para inspiração MiroFish: #FFFFFF base, #EAEAEA bordas,
  #F8F9FA backgrounds, #111827/#374151 textos, #1F2937 CTA principal
- KnowledgeGraph e LiveGraph expandidos para viewBox 600×420
### Performance
- Paralelismo Round 1: Promise.all() para os 4 agentes simultâneos
  redução de ~50% na latência do primeiro round
- Rounds 2+ mantidos sequenciais para preservar contexto do debate

## [3.1.1] - 2026-05-23
### Added
- Exportação .docx binária real via biblioteca docx npm no backend Node.js
- Nova rota POST /api/export/docx no server.ts
- Documento exportado inclui: capa + tabela de metadados + tabela de agentes
  com cores reais + síntese parseada em seções pelo padrão **N. Título** + rodapé
- express.json com limite 2mb para suportar payloads de simulações
### Changed
- exportDoc() migrado de HTML mascarado para .docx binário real
- hexToLightFill() para backgrounds de células com cor semântica por agente

## [3.1.0] - 2026-05-23
### Added
- Extração de entidades antes do debate (Etapa A): extractEntities() com gemini-3.5-flash
  extrai até 20 entidades do arquivo de contexto — empresas, produtos, números, datas
  Aparecem como tags verdes no painel esquerdo e são injetadas como fatos verificados
- Memória estruturada pós-debate (Etapa B): buildDebateMemory() cataloga entidades,
  fatos-chave por agente/rodada, consensos, conflitos e mapa de referências
- ReportAgent com 4 ferramentas declaradas (Etapa C):
  InsightForge / PanoramaSearch / QuickSearch / InterviewSynth
  Usa DebateMemory como contexto, entrega 7 seções obrigatórias
- Nova aba Memória no painel direito: entidades, consensos, conflitos e referências
- Grafo animado em tempo real (LiveGraph) durante o debate —
  mini-grafo no canto superior direito com dot-grid
- Phase Indicator: barra de progresso das 4 fases (Extraindo → Debate → Memória → Relatório)
- Chat com memória: chatWithSynthesis() recebe DebateMemory como contexto,
  ferramentas simuladas via JSON estruturado
- Novas interfaces em types.ts: ExtractedEntity, DebateMemory,
  status 'extracting' e 'processing' no SwarmState
### Changed
- Status 'idle'|'running'|'completed'|'error' expandido com 'extracting' e 'processing'

## [3.0.0] - 2026-05-23
### Added
- Landing page estilo MiroFish: hero com proposta de valor, workflow de 5 passos numerados,
  cards dos 4 packs clicáveis, métricas (4 packs, 16 especialistas) e histórico de simulações
- Logo no header vira link de volta para a landing
- Upload de arquivo de contexto no painel esquerdo (.txt, .md, .csv, .json)
  ou cola de texto diretamente — conteúdo injetado nos prompts dos agentes
- Aba Chat no painel direito (Síntese / Grafo / Chat) após debate terminar
- chatWithSynthesis() exportada: mantém histórico das últimas 6 mensagens,
  usa MODEL_MID para qualidade suficiente sem custo do Pro
- contextFile?: string adicionado ao SwarmState (types.ts)
### Changed
- swarmService.ts: modelo por rodada exclusivo para Gemini:
  rounds intermediários → gemini-2.0-flash
  último round → gemini-3-flash-preview
  síntese → gemini-3.1-pro-preview
- NVIDIA/Llama e outros providers ignoram seleção de modelo, passam direto ao backend
- Referências obrigatórias nos argumentos: [Fonte: Nome, Ano] / [Dados do arquivo]
  / [Estimativa — validar]
- ReportAgent com personalidade própria: compilador, não debatedor
- Síntese com 6 seções: Previsão / Consenso / Recomendações 90 dias /
  Riscos / Mapa de Referências / Conclusão

## [2.5.0] - 2026-05-22
### Added
- Rebranding: MiroFish → CardumEra (Cardume + Era)
- Identidade visual bioluminescente com cores por agente
- Logo SVG animado no header
### Changed
- Todos os prompts migrados para português do Brasil
- Seletor de rodadas: 1 (Rápido) / 2 (Padrão) / 3 (Profundo)
- DEFAULT_AGENTS aponta para Pack de Tendências de Mercado

## [2.4.0] - 2026-03-15

### Added
- Botão "Exportar Doc" no painel de síntese — quarto botão de exportação, destacado em verde
- `exportDoc()` em `exportService.ts` — gera relatório executivo Word-compatível (.doc)
  - Chama `gemini-2.0-flash` para estruturar a síntese em JSON (sumário executivo, citação-chave, seções)
  - Gera HTML Word-compatível com: capa, metadados, tabela de agentes, seções formatadas, síntese completa
  - Download automático como `CardumEra-{timestamp}.doc`
- Estados de progresso no botão: "Estruturando síntese com IA..." → "Gerando documento..."
- Ícone `FileEdit` do lucide-react para o botão Doc
- Estado `docExporting` e `docStatus` no App.tsx para controle de loading

### Notes
- Formato .doc (HTML mascarado) — abre no Word e Google Docs sem dependência de biblioteca externa
- Consome ~500 tokens do Gemini Flash para estruturar a síntese — custo mínimo, modelo mais leve
- Formato .docx binário real planejado para V3 via rota no server.ts


## [2.3.0] - 2026-03-15

### Added
- Componente `KnowledgeGraph` em `App.tsx` — grafo interativo extraído da síntese final
  - Nós categorizados: síntese (verde), consenso (roxo), risco (âmbar), conceito (coral)
  - Simulação de física com forças de repulsão e atração (D3-like puro, sem dependência externa)
  - Interatividade: clicar em um nó destaca suas conexões, hover exibe tooltip
  - Zero tokens extras — grafo gerado 100% no frontend a partir do texto já existente
- Abas no painel direito: **Síntese** / **Grafo** — aparecem somente após `status === 'completed'`
- Ícone `Network` importado do lucide-react para o botão da aba Grafo

### Changed
- `src/services/exportService.ts` — função `sanitizeMarkdown()` que remove crases, blocos de código, tags HTML e formatação antes de exportar texto e JSON
- `exportJSON` envolto em try/catch para evitar quebra silenciosa por markdown malformado
- Branding atualizado para "CardumEra by Eduardo CRM" em todos os metadados de exportação
- Textarea do tópico: `minHeight: 8rem`, `maxHeight: 14rem`, `overflowY: auto` — textos longos rolam internamente sem quebrar o layout

### Fixed
- Fragilidade de parsing apontada pelo NotebookLM: markdown malformado não quebra mais a exportação
- Fragilidade de UX: campo de tópico não colapsa o painel esquerdo com textos muito longos

### Notes
- Knowledge Graph é gerado deterministicamente — não consome tokens adicionais
- V3 planejada: ReportAgent isolado + paralelismo Round 1 com Promise.all()

## [2.2.0] - 2026-03-14

### Changed
- Rebranding do produto: **MiroFish Swarm Engine** → **CardumEra**
- Assinatura no header: `by Eduardo CRM · powered by MiroFish`
- Título do modal de setup atualizado para `CardumEra Local Setup`
- Repositório original MiroFish mantido como referência no modal de setup

### Notes
- Alteração puramente visual — zero impacto em funcionalidade, lógica ou tokens
- MiroFish permanece como engine base e crédito de origem

---

## [2.1.0] - 2026-03-14

### Added
- `src/types.ts` — nova interface `SwarmPack` para agrupamento de agentes especializados
- 4 Swarm Packs de varejo selecionáveis antes de cada simulação:
  - 🛒 **Tendências de Mercado** — Market Analyst, Trend Forecaster, Risk Auditor, Consumer Advocate
  - ⚔️ **Análise Competitiva** — Competitive Intel, Operations Strategist, Brand Strategist, Regulatory Watchdog
  - 🗺️ **Planejamento Estratégico** — Financial Modeler, Growth Hacker, Execution Lead, ESG Advisor
  - 🌎 **Regional Amazônia** — Hydro-Logistics Expert, Bioeconomy Strategist, Community Economist, National Competitor Analyst
- Dropdown seletor de Swarm Pack no painel esquerdo com ícones e descrições
- Troca de pack reseta automaticamente o debate e atualiza os agentes ativos
- Personalidades detalhadas em português para todos os 16 agentes

### Changed
- `src/App.tsx` — adicionado seletor de pack, `ChevronDown` do lucide-react
- `DEFAULT_AGENTS` agora aponta para o Pack de Tendências (compatibilidade mantida)

### Fixed
- Nenhuma regressão — lint e build passaram sem erros

---

## [2.0.0] - 2026-03-14

### Added
- `src/services/exportService.ts` — novo serviço de exportação com três funções:
  - `copyText()`: copia o debate completo em texto puro para o clipboard
  - `exportJSON()`: baixa o estado completo da simulação como arquivo `.json`
  - `exportPDF()`: abre o diálogo de impressão do navegador
- Botões de exportação no painel de síntese (aparecem apenas quando `status === 'completed'`)
- Feedback visual no botão "Copiar texto" — ícone muda para ✓ por 2 segundos após cópia
- Logomark SVG animado bioluminescente no header, substituindo o ícone estático
- Identidade visual por agente: cada agente recebe uma cor-âncora consistente em toda a UI
  - Data Analyst → `#1D9E75` (Bio Green)
  - Creative Visionary → `#7F77DD` (Deep Violet)
  - Critical Skeptic → `#EF9F27` (Amber Signal)
  - Social Humanist → `#D85A30` (Coral Pulse)
- Barra colorida lateral nos cards de agente no painel esquerdo
- Nome do agente colorido no feed de mensagens do debate
- Borda do avatar colorida por agente no feed
- Variáveis CSS de agente em `src/index.css` via `@theme` do Tailwind 4

### Changed
- `src/App.tsx` — integração completa das melhorias visuais e de exportação
- Importações adicionadas: `Copy`, `FileDown`, `Braces`, `Check` do `lucide-react`

### Fixed
- Nenhuma regressão identificada — lint e build passaram sem erros

### Notes
- Exportação PDF funcional via `window.print()` — estilização avançada agendada para V2.3
- Identidade visual mantém compatibilidade total com o Neobrutalismo da V1

---

## [1.0.0] - Lançamento inicial

### Features
- **Multi-Agent Swarm Intelligence:** Simulação de debates entre agentes especializados (Data Analyst, Creative Visionary, Critical Skeptic, Social Humanist)
- **Cascading Fallback Logic:** Seleção inteligente de modelo priorizando `gemini-3.1-pro-preview`, com fallback para `gemini-3-flash-preview` e `gemini-2.0-flash`
- **Full-Stack Architecture:** Integração segura com backend para provedores como Anthropic Claude
- **Claude 3.5 Sonnet Integration:** Suporte ao Claude como provedor alternativo de inteligência
- **Real-time UI:** React, Tailwind CSS e Motion para animações fluidas e fluxo de debate
- **Synthesis Engine:** Rodada final de síntese gerando conclusão estruturada do enxame

### Technical Details
- Frontend: React 19, Vite, Tailwind CSS 4
- Backend: Express 5, Node.js
- AI SDKs: `@google/genai`, `@anthropic-ai/sdk`