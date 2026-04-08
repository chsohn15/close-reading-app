import { useEffect } from 'react';
import { buildSegments } from './parsePassage';

function isMarkVisible(hlType, activeLens) {
  if (activeLens === null) return true;
  if (activeLens === 'none') return false;
  return activeLens === hlType;
}

export default function TextPanel({ passage, activeLens, activeAnnotationId, onMarkClick }) {
  const { meta, title, paragraphs, highlights } = passage;

  // When annotation is activated from the sidebar, scroll the mark into view
  useEffect(() => {
    if (!activeAnnotationId) return;
    const markEl = document.querySelector(`mark[data-annotation="${activeAnnotationId}"]`);
    markEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activeAnnotationId]);

  return (
    <div className="cr-text-panel">
      <div className="cr-meta">{meta}</div>
      <div className="cr-passage-title">{title}</div>
      <div className="cr-passage">
        {paragraphs.map((para, pi) => {
          const segments = buildSegments(para, highlights);
          return (
            <p key={pi}>
              {segments.map((seg, si) => {
                if (seg.kind === 'text') return seg.content;
                const visible = isMarkVisible(seg.hlType, activeLens);
                const isActive = activeAnnotationId === seg.id;
                return (
                  <mark
                    key={si}
                    className={`hl-${seg.hlType}${isActive ? ' hl-active' : ''}`}
                    data-annotation={seg.id}
                    style={!visible ? { background: 'transparent', padding: 0 } : undefined}
                    onClick={e => {
                      e.stopPropagation();
                      onMarkClick(seg.id);
                    }}
                  >
                    {seg.content}
                  </mark>
                );
              })}
            </p>
          );
        })}
      </div>
    </div>
  );
}
