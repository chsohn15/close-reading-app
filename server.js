import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const app = express();
app.use(express.json());

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.post('/api/analyze', async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) {
    return res.status(400).json({ error: 'text is required' });
  }

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1200,
      messages: [{ role: 'user', content: buildPrompt(text.trim()) }],
    });

    const raw = message.content[0].text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analysis failed. Please try again.' });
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

function buildPrompt(text) {
  return `You are a literary scholar performing close reading. Analyze this passage and respond ONLY with a JSON object, no markdown, no preamble.

The "highlights" array identifies short phrases from the passage (verbatim substrings) that are most worth annotating, and maps each to a category and annotation index.

{
  "title": "brief evocative title (max 8 words)",
  "source": "inferred author/work if known, or 'Unknown'",
  "summary": "2-4 sentences of what is literally happening. Plain language. No interpretation.",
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
    {"phrase": "exact verbatim substring", "type": "tone|device|theme", "index": 0},
    {"phrase": "exact verbatim substring", "type": "tone|device|theme", "index": 1},
    {"phrase": "exact verbatim substring", "type": "tone|device|theme", "index": 0},
    {"phrase": "exact verbatim substring", "type": "tone|device|theme", "index": 1}
  ]
}

Pick 4-6 highlights total. Each phrase must appear verbatim in the passage. index refers to which item in the tone/devices/themes array it maps to (0 or 1).

Passage:
${text}`;
}
