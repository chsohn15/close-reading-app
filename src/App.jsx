import { useEffect, useState } from 'react';
import { defaultPassage } from './defaultPassage';
import Header from './Header';
import TextPanel from './TextPanel';
import Sidebar from './Sidebar';

export default function App() {
  const [passage, setPassage] = useState(defaultPassage);
  const [activeLens, setActiveLens] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [activeAnnotationId, setActiveAnnotationId] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Clear active annotation on click outside marks/annotations
  useEffect(() => {
    const handler = e => {
      if (!e.target.closest('mark') && !e.target.closest('.cr-annotation')) {
        setActiveAnnotationId(null);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  const handleMarkClick = id => {
    if (activeAnnotationId === id) {
      setActiveAnnotationId(null);
    } else {
      setActiveAnnotationId(id);
      setActiveTab('analysis');
    }
  };

  const handleAnnotationClick = id => {
    setActiveAnnotationId(prev => (prev === id ? null : id));
  };

  const handleAnalyze = async text => {
    setAnalyzing(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY ?? '',
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1200,
          messages: [{ role: 'user', content: buildPrompt(text) }],
        }),
      });

      const data = await res.json();
      const raw = data.content[0].text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);

      setPassage({
        meta: parsed.source,
        title: parsed.title,
        summary: parsed.summary,
        paragraphs: text.split(/\n\n+/).filter(p => p.trim()),
        highlights: parsed.highlights,
        tone: parsed.tone,
        devices: parsed.devices,
        themes: parsed.themes,
      });
      setActiveAnnotationId(null);
      setActiveTab('summary');
    } catch {
      alert('Could not analyze passage. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="cr-app">
      <Header activeLens={activeLens} onLensChange={setActiveLens} />
      <div className="cr-body">
        <TextPanel
          passage={passage}
          activeLens={activeLens}
          activeAnnotationId={activeAnnotationId}
          onMarkClick={handleMarkClick}
        />
        <Sidebar
          passage={passage}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          activeAnnotationId={activeAnnotationId}
          onAnnotationClick={handleAnnotationClick}
          onAnalyze={handleAnalyze}
          analyzing={analyzing}
        />
      </div>
    </div>
  );
}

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
