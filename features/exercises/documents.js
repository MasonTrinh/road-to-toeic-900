// Only infer a table from consecutive rows with consistent, non-empty cells.
export function passageDocuments(passage) {
  if (passage.documents?.length) return passage.documents;
  return (passage.text || '').split(/^\s*—{3,}\s*$/m).filter(s => s.trim()).map(text => {
    const blocks = [];
    const lines = text.trim().split(/\r?\n/);
    let plain = [];
    const flush = () => {
      const text = plain.join('\n').trim();
      if (text) blocks.push({ type: 'paragraph', text });
      plain = [];
    };
    for (let i = 0; i < lines.length;) {
      const start = i;
      const rows = [];
      while (i < lines.length && lines[i].includes(' | ')) {
        rows.push({ cells: lines[i++].split('|').map(c => c.trim()) });
      }
      if (!rows.length) plain.push(lines[i++]);
      else if (rows.length < 2 || rows.some(r =>
        r.cells.length !== rows[0].cells.length || r.cells.some(c => !c))) {
        plain.push(...lines.slice(start, i));
      } else {
        flush();
        blocks.push({ type: 'table', rows });
      }
    }
    flush();
    return { blocks };
  });
}
