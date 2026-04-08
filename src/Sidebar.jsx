import { useEffect, useState } from 'react';

const TABS = [
  { id: 'summary', label: 'Summary' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'paste', label: 'Your text' },
];

const TYPE_COLORS = { tone: '#D4A010', device: '#3A8CC4', theme: '#3A9E5A' };

function AnnotationItem({ id, color, label, note, isHighlighted, onClick }) {
  return (
    <div
      id={`ann-${id}`}
      className={`cr-annotation${isHighlighted ? ' highlighted' : ''}`}
      onClick={e => { e.stopPropagation(); onClick(); }}
    >
      <div className="cr-dot" style={{ background: color }} />
      <div className="cr-annotation-text">
        <strong>{label}.</strong> {note}
      </div>
    </div>
  );
}

export default function Sidebar({ passage, activeTab, onTabChange, activeAnnotationId, onAnnotationClick, onAnalyze, analyzing }) {
  const [userText, setUserText] = useState('');

  // When a mark is clicked (activating analysis tab), scroll the annotation into view
  useEffect(() => {
    if (!activeAnnotationId || activeTab !== 'analysis') return;
    setTimeout(() => {
      document.getElementById(`ann-${activeAnnotationId}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 0);
  }, [activeAnnotationId, activeTab]);

  return (
    <div className="cr-sidebar">
      <div className="cr-tabs">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`cr-tab${activeTab === tab.id ? ' active' : ''}`}
            onClick={e => { e.stopPropagation(); onTabChange(tab.id); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={`cr-analysis${activeTab !== 'summary' ? ' hidden' : ''}`}>
        <div className="cr-section">
          <div className="cr-section-label">What is literally happening</div>
          <div className="cr-summary-box">
            <p>{passage.summary}</p>
          </div>
        </div>
      </div>

      <div className={`cr-analysis${activeTab !== 'analysis' ? ' hidden' : ''}`}>
        <div className="cr-section">
          <div className="cr-section-label">Tone</div>
          {passage.tone.map((item, i) => (
            <AnnotationItem
              key={i}
              id={`tone-${i}`}
              color={TYPE_COLORS.tone}
              label={item.label}
              note={item.note}
              isHighlighted={activeAnnotationId === `tone-${i}`}
              onClick={() => onAnnotationClick(`tone-${i}`)}
            />
          ))}
        </div>
        <div className="cr-section">
          <div className="cr-section-label">Literary devices</div>
          {passage.devices.map((item, i) => (
            <AnnotationItem
              key={i}
              id={`device-${i}`}
              color={TYPE_COLORS.device}
              label={item.label}
              note={item.note}
              isHighlighted={activeAnnotationId === `device-${i}`}
              onClick={() => onAnnotationClick(`device-${i}`)}
            />
          ))}
        </div>
        <div className="cr-section">
          <div className="cr-section-label">Themes</div>
          {passage.themes.map((item, i) => (
            <AnnotationItem
              key={i}
              id={`theme-${i}`}
              color={TYPE_COLORS.theme}
              label={item.label}
              note={item.note}
              isHighlighted={activeAnnotationId === `theme-${i}`}
              onClick={() => onAnnotationClick(`theme-${i}`)}
            />
          ))}
        </div>
      </div>

      <div className={`cr-input-area${activeTab !== 'paste' ? ' hidden' : ''}`}>
        <div className="cr-input-label">Paste your passage</div>
        <textarea
          value={userText}
          onChange={e => setUserText(e.target.value)}
          placeholder="Paste any passage here — a novel excerpt, a legal clause, a poem…"
        />
        <button
          className="cr-analyze-btn"
          disabled={analyzing || !userText.trim()}
          onClick={() => onAnalyze(userText.trim())}
        >
          {analyzing ? 'Analyzing\u2026' : 'Analyze with Claude \u2197'}
        </button>
        {analyzing && (
          <div className="cr-loading">
            <div className="cr-skel" style={{ width: '80%' }} />
            <div className="cr-skel" style={{ width: '65%' }} />
            <div className="cr-skel" style={{ width: '90%' }} />
            <div className="cr-skel" style={{ width: '55%' }} />
          </div>
        )}
      </div>

      <div className="cr-legend">
        <div className="cr-legend-item">
          <div className="cr-swatch" style={{ background: '#FFF0C2', border: '0.5px solid #D4A010' }} />
          Tone
        </div>
        <div className="cr-legend-item">
          <div className="cr-swatch" style={{ background: '#D8EEF9', border: '0.5px solid #3A8CC4' }} />
          Device
        </div>
        <div className="cr-legend-item">
          <div className="cr-swatch" style={{ background: '#E2F4E8', border: '0.5px solid #3A9E5A' }} />
          Theme
        </div>
      </div>
    </div>
  );
}
