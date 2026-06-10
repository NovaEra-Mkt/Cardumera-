import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, LevelFormat,
} from "docx";

// ─── Helpers de documento ────────────────────────────────────────────────────

const TEAL = '1D9E75', DARK = '141414', LTEAL = 'E1F5EE', LGRAY = 'F5F5F3', MGRAY = 'E4E3E0';

const bd = { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' };
const borders = { top: bd, bottom: bd, left: bd, right: bd };
const nb = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const nob = { top: nb, bottom: nb, left: nb, right: nb };

function h1(t: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 340, after: 100 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: TEAL, space: 6 } },
    children: [new TextRun({ text: t, bold: true, size: 32, font: 'Arial', color: DARK })],
  });
}

function body(t: string, opts: any = {}) {
  return new Paragraph({
    spacing: { before: 60, after: 100 },
    children: [new TextRun({ text: t, size: 22, font: 'Arial', color: DARK, ...opts })],
  });
}

function bul(t: string) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: { before: 40, after: 40 },
    children: [new TextRun({ text: t, size: 22, font: 'Arial', color: '333333' })],
  });
}

function sp() {
  return new Paragraph({ spacing: { before: 60, after: 60 }, children: [new TextRun('')] });
}

function quote(t: string) {
  return new Paragraph({
    spacing: { before: 80, after: 80 },
    indent: { left: 480, right: 480 },
    border: { left: { style: BorderStyle.SINGLE, size: 12, color: TEAL, space: 12 } },
    children: [new TextRun({ text: t, size: 24, font: 'Arial', color: DARK, italics: true, bold: true })],
  });
}

function metaCell(label: string, value: string, fill: string = LGRAY) {
  return new TableCell({
    borders: nob, width: { size: 2256, type: WidthType.DXA },
    shading: { fill, type: ShadingType.CLEAR },
    margins: { top: 120, bottom: 120, left: 160, right: 160 },
    children: [
      new Paragraph({ children: [new TextRun({ text: label, size: 18, font: 'Arial', color: '666666' })] }),
      new Paragraph({ children: [new TextRun({ text: value, bold: true, size: 22, font: 'Arial', color: DARK })] }),
    ],
  });
}

function hdrCell(text: string, width: number) {
  return new TableCell({
    borders, width: { size: width, type: WidthType.DXA },
    shading: { fill: '333333', type: ShadingType.CLEAR },
    margins: { top: 80, bottom: 80, left: 140, right: 140 },
    children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 21, font: 'Arial', color: 'FFFFFF' })] })],
  });
}

function agentCell(name: string, role: string, fill: string, color: string) {
  return new TableCell({
    borders, width: { size: 2256, type: WidthType.DXA },
    shading: { fill, type: ShadingType.CLEAR },
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    children: [
      new Paragraph({ children: [new TextRun({ text: name, bold: true, size: 21, font: 'Arial', color })] }),
      new Paragraph({ children: [new TextRun({ text: role, size: 18, font: 'Arial', color: '666666' })] }),
    ],
  });
}

// Converte hex #RRGGBB → "RRGGBB" e gera fundo claro
function hexToFill(hex: string) {
  const clean = (hex || '#1D9E75').replace('#', '').trim();
  return clean.slice(0, 6).padEnd(6, '0');
}

function hexToLightFill(hex: string) {
  const clean = (hex || '').replace('#', '').trim().toUpperCase();
  if (clean.startsWith('1D9E75')) return 'E1F5EE'; // Teal soft
  if (clean.startsWith('7F77DD')) return 'ECEBFC'; // Purple soft
  if (clean.startsWith('EF9F27')) return 'FDF3E5'; // Orange soft
  if (clean.startsWith('D85A30')) return 'F9ECE8'; // Red/Orange soft
  return 'F5F5F3'; // Fallback light gray
}

// ─── Gerador do .docx ────────────────────────────────────────────────────────

async function buildDocx(payload: any): Promise<Buffer> {
  const { topic, packName, agents, maxRounds, finalPrediction, provider } = payload;
  const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

  // Sanitiza markdown
  const sanitize = (t: string) => t
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();

  // Processa síntese em seções pelo padrão **N. Título**
  const synthText = sanitize(finalPrediction || '');
  const synthSections: { title: string; lines: string[] }[] = [];
  let currentSection: { title: string; lines: string[] } | null = null;

  for (const rawLine of (finalPrediction || '').split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const sectionMatch = line.match(/^\*{0,2}(\d+)\.\s+(.+?)\*{0,2}$/);
    if (sectionMatch) {
      if (currentSection) synthSections.push(currentSection);
      currentSection = { title: sectionMatch[2].replace(/\*/g, '').trim(), lines: [] };
    } else if (currentSection) {
      const clean = line.replace(/^[\-\*•]\s*/, '').replace(/\*\*/g, '').trim();
      if (clean.length > 2) currentSection.lines.push(clean);
    }
  }
  if (currentSection) synthSections.push(currentSection);

  // Células dos agentes
  const agentCells = (agents || []).map((a: any) => {
    const fill = hexToLightFill(a.color);
    const color = hexToFill(a.color);
    return agentCell(a.name, a.role, fill, color);
  });
  // Preenche até 4 colunas
  while (agentCells.length < 4) agentCells.push(agentCell('—', '—', LGRAY, '888888'));
  const agentColW = Math.floor(9026 / agentCells.length);

  const children: any[] = [
    // ── CAPA ──
    new Paragraph({ spacing: { before: 1200, after: 200 }, children: [new TextRun({ text: 'CardumEra', bold: true, size: 64, font: 'Arial', color: TEAL })] }),
    new Paragraph({ spacing: { before: 0, after: 60 }, children: [new TextRun({ text: 'Swarm Intelligence Report', size: 32, font: 'Arial', color: DARK })] }),
    new Paragraph({ spacing: { before: 0, after: 600 }, children: [new TextRun({ text: 'by Eduardo CRM · powered by MiroFish', size: 22, font: 'Arial', color: '888888' })] }),
    new Paragraph({ spacing: { before: 0, after: 40 }, border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: MGRAY } }, children: [new TextRun('')] }),
    sp(),
    new Paragraph({ spacing: { before: 60, after: 20 }, children: [new TextRun({ text: 'RELATÓRIO EXECUTIVO', size: 18, font: 'Arial', color: '888888', bold: true })] }),
    new Paragraph({ spacing: { before: 0, after: 20 }, children: [new TextRun({ text: sanitize(topic), bold: true, size: 34, font: 'Arial', color: DARK })] }),
    new Paragraph({ spacing: { before: 0, after: 40 }, children: [new TextRun({ text: date, size: 22, font: 'Arial', color: '666666' })] }),
    sp(),
    // ── METADADOS ──
    new Table({
      width: { size: 9026, type: WidthType.DXA },
      columnWidths: [2256, 2256, 2257, 2257],
      rows: [new TableRow({ children: [
        metaCell('Swarm Pack', packName || '—', LTEAL),
        metaCell('Rodadas', `${maxRounds} rodadas`),
        metaCell('Agentes', `${(agents || []).length} especialistas`),
        metaCell('Data', date),
      ] })],
    }),
    sp(), sp(), sp(),

    // ── AGENTES ──
    h1('Especialistas da Simulação'),
    new Table({
      width: { size: 9026, type: WidthType.DXA },
      columnWidths: Array(agentCells.length).fill(agentColW),
      rows: [new TableRow({ children: agentCells })],
    }),
    sp(),
  ];

  // ── SÍNTESE ──
  if (synthSections.length > 0) {
    children.push(h1('Síntese do Enxame — ReportAgent'));
    children.push(sp());
    for (const sec of synthSections) {
      children.push(new Paragraph({
        spacing: { before: 260, after: 80 },
        children: [new TextRun({ text: sec.title, bold: true, size: 26, font: 'Arial', color: TEAL })],
      }));
      for (const line of sec.lines) {
        const isBullet = /^[\-\*•]/.test(line) || (line.length < 200 && sec.lines.length > 1);
        if (isBullet) {
          children.push(bul(line));
        } else {
          children.push(body(line));
        }
      }
      children.push(sp());
    }
  } else {
    // Fallback: síntese como texto corrido
    children.push(h1('Síntese do Enxame'));
    children.push(sp());
    for (const line of synthText.split('\n')) {
      const t = line.trim();
      if (!t) { children.push(sp()); continue; }
      if (/^[\-\*•]/.test(t)) children.push(bul(t.replace(/^[\-\*•]\s*/, '')));
      else children.push(body(t));
    }
  }

  // ── SIMULAÇÃO DE MUNDO ──
  const sim = payload.simulation;
  if (sim && sim.posts && sim.posts.length > 0) {
    children.push(sp());
    children.push(h1('Simulação de Mundo'));
    children.push(sp());

    // Metadados da simulação
    const simEntities = sim.entities || [];
    const totalRounds = sim.totalRounds || 0;
    children.push(new Paragraph({
      spacing: { before: 0, after: 120 },
      children: [
        new TextRun({ text: `${simEntities.length} entidades  ·  ${totalRounds} rodadas  ·  ${sim.posts.length} interações`, size: 20, font: 'Arial', color: '888888' }),
      ],
    }));

    // Tabela de entidades
    if (simEntities.length > 0) {
      children.push(new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [new TextRun({ text: 'Atores do Cenário', bold: true, size: 24, font: 'Arial', color: TEAL })],
      }));
      const entCells = simEntities.map((e: any) => {
        const fill = hexToLightFill(e.color || '#1D9E75');
        const color = hexToFill(e.color || '#1D9E75');
        const colW = Math.floor(9026 / simEntities.length);
        return new TableCell({
          borders, width: { size: colW, type: WidthType.DXA },
          shading: { fill, type: ShadingType.CLEAR },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: [
            new Paragraph({ children: [new TextRun({ text: `${e.avatar || ''} ${e.name}`, bold: true, size: 20, font: 'Arial', color })] }),
            new Paragraph({ children: [new TextRun({ text: e.type, size: 17, font: 'Arial', color: '888888' })] }),
            new Paragraph({ children: [new TextRun({ text: e.objective || '', size: 17, font: 'Arial', color: '555555', italics: true })] }),
          ],
        });
      });
      children.push(new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: simEntities.map(() => Math.floor(9026 / simEntities.length)),
        rows: [new TableRow({ children: entCells })],
      }));
      children.push(sp());
    }

    // Posts por rodada
    const SENTIMENT_COLORS: Record<string, string> = {
      positivo: '1D9E75', negativo: 'C0392B', neutro: '666666', alerta: 'EF9F27',
    };
    const SENTIMENT_BG: Record<string, string> = {
      positivo: 'E1F5EE', negativo: 'FDECEA', neutro: 'F5F5F3', alerta: 'FDF3E5',
    };

    // Agrupar posts por rodada
    const rounds: Record<number, any[]> = {};
    sim.posts.forEach((p: any) => {
      if (!rounds[p.round]) rounds[p.round] = [];
      rounds[p.round].push(p);
    });

    for (const roundNum of Object.keys(rounds).sort((a,b) => Number(a)-Number(b))) {
      const roundPosts = rounds[Number(roundNum)];
      children.push(new Paragraph({
        spacing: { before: 200, after: 60 },
        children: [new TextRun({ text: `Rodada ${roundNum}`, bold: true, size: 22, font: 'Arial', color: '444444' })],
      }));
      for (const post of roundPosts) {
        const entity = simEntities.find((e: any) => e.name === post.entityId) || simEntities[0];
        const sentColor = SENTIMENT_COLORS[post.sentiment] || '666666';
        const sentBg = SENTIMENT_BG[post.sentiment] || 'F5F5F3';
        const entityName = entity?.name || post.entityId;
        children.push(new Paragraph({
          spacing: { before: 60, after: 40 },
          indent: { left: 360 },
          border: { left: { style: BorderStyle.SINGLE, size: 6, color: sentColor, space: 8 } },
          children: [
            new TextRun({ text: `${entity?.avatar || ''} ${entityName}  `, bold: true, size: 20, font: 'Arial', color: hexToFill(entity?.color || '#666666') }),
            new TextRun({ text: `[${post.sentiment}]`, size: 18, font: 'Arial', color: sentColor }),
            new TextRun({ text: `\n${post.content}`, size: 21, font: 'Arial', color: '333333', break: 1 }),
          ],
        }));
      }
    }

    // World Report
    if (sim.worldReport) {
      children.push(sp());
      children.push(new Paragraph({
        spacing: { before: 260, after: 80 },
        children: [new TextRun({ text: 'World Report — Síntese da Simulação', bold: true, size: 26, font: 'Arial', color: TEAL })],
      }));
      const wrText = sim.worldReport
        .replace(/```[\s\S]*?```/g, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/#{1,6}\s+/g, '');
      for (const rawLine of wrText.split('\n')) {
        const line = rawLine.trim();
        if (!line) { children.push(sp()); continue; }
        const sectionMatch = line.match(/^\*{0,2}(\d+)\.\s+(.+?)\*{0,2}$/);
        if (sectionMatch) {
          children.push(new Paragraph({
            spacing: { before: 200, after: 60 },
            children: [new TextRun({ text: sectionMatch[2].replace(/\*/g,'').trim(), bold: true, size: 22, font: 'Arial', color: TEAL })],
          }));
        } else if (/^[\-\*•]/.test(line)) {
          children.push(bul(line.replace(/^[\-\*•]\s*/, '')));
        } else {
          children.push(body(line));
        }
      }
    }
    children.push(sp());
  }

  // ── RODAPÉ FINAL ──
  children.push(sp());
  children.push(new Paragraph({
    spacing: { before: 480, after: 0 },
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: MGRAY, space: 8 } },
    children: [
      new TextRun({ text: 'Gerado por CardumEra  ·  ', size: 18, font: 'Arial', color: '888888' }),
      new TextRun({ text: 'by Eduardo CRM', size: 18, font: 'Arial', color: TEAL }),
      new TextRun({ text: `  ·  powered by MiroFish  ·  ${date}`, size: 18, font: 'Arial', color: '888888' }),
    ],
  }));

  const doc = new Document({
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 32, bold: true, font: 'Arial', color: DARK }, paragraph: { spacing: { before: 340, after: 100 }, outlineLevel: 0 } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      headers: { default: new Header({ children: [new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: TEAL, space: 6 } }, children: [new TextRun({ text: 'CardumEra  ', bold: true, size: 20, font: 'Arial', color: TEAL }), new TextRun({ text: 'by Eduardo CRM · powered by MiroFish', size: 18, font: 'Arial', color: '888888' })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 4, color: MGRAY, space: 4 } }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${sanitize(topic).slice(0, 50)}  ·  Página `, size: 18, font: 'Arial', color: '888888' }), new TextRun({ children: [PageNumber.CURRENT], size: 18, font: 'Arial', color: '888888' })] })] }) },
      children,
    }],
  });

  return await Packer.toBuffer(doc);
}

// ─── Servidor ────────────────────────────────────────────────────────────────

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '4mb' }));

  let ai: GoogleGenAI | null = null;
  function getGeminiClient() {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("A chave GEMINI_API_KEY está faltando nas variáveis de ambiente do servidor.");
      ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { "User-Agent": "aistudio-build" } } });
    }
    return ai;
  }

  function getNvidiaKey() {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) throw new Error("A chave NVIDIA_API_KEY está faltando nas variáveis de ambiente.");
    return apiKey;
  }

  // ── Rota swarm ──
  app.post("/api/swarm/generate", async (req, res) => {
    const { prompt, provider = "llama", model } = req.body;
    try {
      if (provider === "gemini") {
        const client = getGeminiClient();
        const preferredModel = model || "gemini-3.5-flash";
        const fallbacks = ["gemini-3.5-flash", "gemini-3.1-pro-preview"];
        const queue = [preferredModel, ...fallbacks.filter(m => m !== preferredModel)];
        let lastError: any = null;
        for (const modelName of queue) {
          try {
            const response = await client.models.generateContent({ model: modelName, contents: [{ role: "user", parts: [{ text: prompt }] }] });
            if (response.text) return res.json({ text: response.text });
          } catch (err: any) { lastError = err; }
        }
        throw lastError || new Error("Todos os modelos Gemini falharam.");
      } else {
        const apiKey = getNvidiaKey();
        const nvidiaModel = process.env.NVIDIA_MODEL || "meta/llama-3.1-70b-instruct";
        const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({ model: nvidiaModel, messages: [{ role: "user", content: prompt }], temperature: 0.2, max_tokens: 1536 }),
        });
        if (!response.ok) throw new Error(`Erro NVIDIA (${response.status}): ${await response.text()}`);
        const data = await response.json() as any;
        return res.json({ text: data.choices?.[0]?.message?.content || "Sem resultado." });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Internal Server Error" });
    }
  });

  // ── Rota exportação .docx ──
  app.post("/api/export/docx", async (req, res) => {
    try {
      const buffer = await buildDocx(req.body);
      const filename = `CardumEra-${Date.now()}.docx`;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: any) {
      console.error('[CardumEra] Erro ao gerar .docx:', error);
      res.status(500).json({ error: error.message || 'Erro ao gerar documento.' });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Server running on http://localhost:${PORT}`));
}

startServer();
