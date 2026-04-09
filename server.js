import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import rateLimit from 'express-rate-limit';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const app = express();
app.use(express.json());

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const resultCache = new Map();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: JSON.stringify({ error: 'Too many requests. Please wait a moment.' }),
  standardHeaders: true,
  legacyHeaders: false,
});

async function runAgent(prompt, maxTokens, model = 'claude-sonnet-4-20250514') {
  const message = await client.messages.create({
    model,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });
  return JSON.parse(message.content[0].text.replace(/```json|```/g, '').trim());
}

app.post('/api/analyze', limiter, async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) {
    return res.status(400).json({ error: 'text is required' });
  }

  res.setHeader('Content-Type', 'application/x-ndjson');
  const send = obj => res.write(JSON.stringify(obj) + '\n');

  try {
    const passage = text.trim();
    const cacheKey = createHash('sha256').update(passage).digest('hex');

    if (resultCache.has(cacheKey)) {
      send({ stage: 'done', data: resultCache.get(cacheKey) });
      res.end();
      return;
    }

    // Step 1: Identify source, tones, devices, and themes in one call
    send({ stage: 'analysis' });
    const analysis = await runAgent(buildAnalysisPrompt(passage), 800, 'claude-haiku-4-5-20251001');

    // Step 2: Synthesis agent writes summary with full context
    send({ stage: 'synthesis' });
    const synthesis = await runAgent(buildSynthesisPrompt(passage, analysis), 300);

    const result = {
      title: analysis.title,
      source: analysis.source,
      summary: synthesis.summary,
      tone: analysis.tone,
      devices: analysis.devices,
      themes: analysis.themes,
      highlights: analysis.highlights ?? [],
    };
    resultCache.set(cacheKey, result);
    send({ stage: 'done', data: result });
    res.end();
  } catch (err) {
    console.error(err);
    send({ stage: 'error', error: 'Analysis failed. Please try again.' });
    res.end();
  }
});

// Serve the built frontend in production
if (process.env.NODE_ENV === 'production') {
  const __dir = dirname(fileURLToPath(import.meta.url));
  app.use(express.static(join(__dir, 'dist')));
  app.get('*', (_, res) => res.sendFile(join(__dir, 'dist', 'index.html')));
}

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

function buildAnalysisPrompt(text) {
  return `You are a literary scholar. Analyze this passage: identify its source, 2 distinct tones, 2 literary devices, 2 themes, and the verbatim phrases that best illustrate each.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "title": "brief evocative title (max 8 words)",
  "source": "inferred author/work if known, or 'Unknown'",
  "tone": [
    {"label": "2-3 word label", "note": "1-2 sentence analysis"},
    {"label": "2-3 word label", "note": "1-2 sentence analysis"}
  ],
  "devices": [
    {"label": "device name", "note": "1-2 sentence analysis"},
    {"label": "device name", "note": "1-2 sentence analysis"}
  ],
  "themes": [
    {"label": "theme name", "note": "1-2 sentence analysis"},
    {"label": "theme name", "note": "1-2 sentence analysis"}
  ],
  "highlights": [
    {"phrase": "exact verbatim substring", "type": "tone", "index": 0},
    {"phrase": "exact verbatim substring", "type": "tone", "index": 1},
    {"phrase": "exact verbatim substring", "type": "device", "index": 0},
    {"phrase": "exact verbatim substring", "type": "device", "index": 1},
    {"phrase": "exact verbatim substring", "type": "theme", "index": 0},
    {"phrase": "exact verbatim substring", "type": "theme", "index": 1}
  ]
}

Rules:
- Each phrase in highlights must appear verbatim in the passage
- index refers to which item in its respective array it illustrates (0 or 1)

Passage:
${text}`;
}

function buildSynthesisPrompt(text, analysis) {
  return `You are a literary scholar. Below is an analysis of a passage. Write a plain-language summary of what is literally happening.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "summary": "2-4 sentences of what is literally happening. Plain language. No interpretation."
}

Source: ${analysis.source}

Tone analysis:
${analysis.tone.map(t => `- ${t.label}: ${t.note}`).join('\n')}

Literary devices:
${analysis.devices.map(d => `- ${d.label}: ${d.note}`).join('\n')}

Themes:
${analysis.themes.map(t => `- ${t.label}: ${t.note}`).join('\n')}

Passage:
${text}`;
}
