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

    // Step 1: Identify author, work, and title
    send({ stage: 'triage' });
    const triage = await runAgent(buildTriagePrompt(passage), 150, 'claude-haiku-4-5-20251001');

    // Step 2: Specialist agents run in parallel
    send({ stage: 'specialists' });
    const [tone, devices, themes] = await Promise.all([
      runAgent(buildTonePrompt(passage), 500, 'claude-haiku-4-5-20251001'),
      runAgent(buildDevicePrompt(passage), 500, 'claude-haiku-4-5-20251001'),
      runAgent(buildThemePrompt(passage), 500, 'claude-haiku-4-5-20251001'),
    ]);

    // Step 3: Synthesis agent writes summary with full context
    send({ stage: 'synthesis' });
    const synthesis = await runAgent(
      buildSynthesisPrompt(passage, triage, tone, devices, themes),
      300
    );

    const result = {
      title: triage.title,
      source: triage.source,
      summary: synthesis.summary,
      tone: tone.tone,
      devices: devices.devices,
      themes: themes.themes,
      highlights: [
        ...(tone.highlights ?? []),
        ...(devices.highlights ?? []),
        ...(themes.highlights ?? []),
      ],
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

function buildTriagePrompt(text) {
  return `You are a literary scholar. Identify the source of this passage.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "title": "brief evocative title (max 8 words)",
  "source": "inferred author/work if known, or 'Unknown'"
}

Passage:
${text}`;
}

function buildTonePrompt(text) {
  return `You are a literary scholar specializing in tonal analysis. Identify 2 distinct tones in this passage and highlight the phrases that best exemplify each.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "tone": [
    {"label": "2-3 word label", "note": "1-2 sentence analysis"},
    {"label": "2-3 word label", "note": "1-2 sentence analysis"}
  ],
  "highlights": [
    {"phrase": "exact verbatim substring", "type": "tone", "index": 0},
    {"phrase": "exact verbatim substring", "type": "tone", "index": 1}
  ]
}

Rules:
- Each phrase must appear verbatim in the passage
- index refers to which tone item it illustrates (0 or 1)
- Pick the single most striking phrase for each tone

Passage:
${text}`;
}

function buildDevicePrompt(text) {
  return `You are a literary scholar specializing in rhetorical and literary devices. Identify 2 distinct literary devices used in this passage and highlight the phrases that demonstrate each.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "devices": [
    {"label": "device name", "note": "1-2 sentence analysis"},
    {"label": "device name", "note": "1-2 sentence analysis"}
  ],
  "highlights": [
    {"phrase": "exact verbatim substring", "type": "device", "index": 0},
    {"phrase": "exact verbatim substring", "type": "device", "index": 1}
  ]
}

Rules:
- Each phrase must appear verbatim in the passage
- index refers to which device item it illustrates (0 or 1)
- Pick the shortest phrase that clearly demonstrates the device

Passage:
${text}`;
}

function buildThemePrompt(text) {
  return `You are a literary scholar specializing in thematic analysis. Identify 2 distinct themes in this passage and highlight the phrases that best embody each.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "themes": [
    {"label": "theme name", "note": "1-2 sentence analysis"},
    {"label": "theme name", "note": "1-2 sentence analysis"}
  ],
  "highlights": [
    {"phrase": "exact verbatim substring", "type": "theme", "index": 0},
    {"phrase": "exact verbatim substring", "type": "theme", "index": 1}
  ]
}

Rules:
- Each phrase must appear verbatim in the passage
- index refers to which theme item it illustrates (0 or 1)
- Choose phrases that crystallize the thematic content

Passage:
${text}`;
}

function buildSynthesisPrompt(text, triage, tone, devices, themes) {
  return `You are a literary scholar. Below is a specialist analysis of a passage broken down by tone, literary devices, and themes. Write a plain-language summary of what is literally happening in the passage.
Respond ONLY with a JSON object, no markdown, no preamble.

{
  "summary": "2-4 sentences of what is literally happening. Plain language. No interpretation."
}

Source: ${triage.source}

Tone analysis:
${tone.tone.map(t => `- ${t.label}: ${t.note}`).join('\n')}

Literary devices:
${devices.devices.map(d => `- ${d.label}: ${d.note}`).join('\n')}

Themes:
${themes.themes.map(t => `- ${t.label}: ${t.note}`).join('\n')}

Passage:
${text}`;
}
