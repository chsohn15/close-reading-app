import { useEffect, useState } from 'react';
import { defaultPassage } from './defaultPassage';
import Header from './Header';
import HomePage from './HomePage';
import TextPanel from './TextPanel';
import Sidebar from './Sidebar';

export default function App() {
  const [passage, setPassage] = useState(defaultPassage);
  const [mode, setMode] = useState('home'); // 'home' | 'reading'
  const [activeLens, setActiveLens] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [activeAnnotationId, setActiveAnnotationId] = useState(null);
  const [analyzeStage, setAnalyzeStage] = useState(null);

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
    setAnalyzeStage('triage');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? 'Request failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.stage === 'error') throw new Error(event.error);
          if (event.stage === 'done') {
            const parsed = event.data;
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
            setMode('reading');
          } else {
            setAnalyzeStage(event.stage);
          }
        }
      }
    } catch (err) {
      alert(err.message ?? 'Could not analyze passage. Please try again.');
    } finally {
      setAnalyzeStage(null);
    }
  };

  const handleExample = () => {
    setPassage(defaultPassage);
    setActiveAnnotationId(null);
    setActiveTab('summary');
    setMode('reading');
  };

  const goHome = () => {
    setMode('home');
    setActiveLens(null);
  };

  return (
    <div className="cr-app">
      <Header
        activeLens={activeLens}
        onLensChange={setActiveLens}
        mode={mode}
        onHome={goHome}
        onNewPassage={goHome}
      />
      {mode === 'home' ? (
        <HomePage
          onAnalyze={handleAnalyze}
          analyzeStage={analyzeStage}
          onExample={handleExample}
        />
      ) : (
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
          />
        </div>
      )}
    </div>
  );
}
