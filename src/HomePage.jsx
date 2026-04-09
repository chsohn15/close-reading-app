import { useState } from 'react';

const STAGE_LABELS = {
  triage:      'Identifying source…',
  specialists: 'Reading for tone, devices, and themes…',
  synthesis:   'Writing summary…',
};

export default function HomePage({ onAnalyze, analyzeStage, onExample }) {
  const [userText, setUserText] = useState('');
  const analyzing = analyzeStage !== null;

  return (
    <div className="cr-home-wrapper">
      <div className="cr-home">
        <div className="cr-home-hero">
          <h1 className="cr-home-title">Close Reader</h1>
          <p className="cr-home-tagline">
            Paste any passage — a novel excerpt, a legal brief, a poem — and Claude
            will annotate it for tone, literary devices, and themes. Click any
            highlighted phrase to explore the analysis.
          </p>
        </div>

        <textarea
          className="cr-home-textarea"
          value={userText}
          onChange={e => setUserText(e.target.value)}
          placeholder="Paste any passage here…"
          disabled={analyzing}
          autoFocus
        />

        {analyzing ? (
          <div className="cr-loading cr-home-loading">
            <div className="cr-skel" style={{ width: '75%' }} />
            <div className="cr-skel" style={{ width: '90%' }} />
            <div className="cr-skel" style={{ width: '60%' }} />
            <div className="cr-skel" style={{ width: '82%' }} />
            <div className="cr-skel" style={{ width: '50%' }} />
            {analyzeStage && (
              <p className="cr-stage-label">{STAGE_LABELS[analyzeStage]}</p>
            )}
          </div>
        ) : (
          <div className="cr-home-actions">
            <button
              className="cr-analyze-btn cr-analyze-btn--home"
              disabled={!userText.trim()}
              onClick={() => onAnalyze(userText.trim())}
            >
              Analyze with Claude ↗
            </button>
            <button className="cr-example-btn" onClick={onExample}>
              Try a passage from Mrs Dalloway →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
