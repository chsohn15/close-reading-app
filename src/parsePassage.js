/**
 * Split a paragraph of text into alternating plain-text and highlighted segments.
 * Highlights that don't appear in the given paragraph are ignored.
 */
export function buildSegments(paragraphText, highlights) {
  const relevant = highlights
    .map(h => ({ ...h, pos: paragraphText.indexOf(h.phrase) }))
    .filter(h => h.pos !== -1)
    .sort((a, b) => a.pos - b.pos);

  const segments = [];
  let cursor = 0;
  for (const h of relevant) {
    if (h.pos > cursor) {
      segments.push({ kind: 'text', content: paragraphText.slice(cursor, h.pos) });
    }
    segments.push({
      kind: 'mark',
      content: h.phrase,
      hlType: h.type,
      index: h.index,
      id: `${h.type}-${h.index}`,
    });
    cursor = h.pos + h.phrase.length;
  }
  if (cursor < paragraphText.length) {
    segments.push({ kind: 'text', content: paragraphText.slice(cursor) });
  }
  return segments;
}
