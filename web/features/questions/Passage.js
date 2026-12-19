'use client';

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Modal } from '@/shared/ui/organisms/Modal';
import { passageDocuments } from '../exercises/documents';

function DataTable({ table }) {
  return (
    <div className="document-table" tabIndex={0}>
      <table>
        {table.caption && <caption>{table.caption}</caption>}
        {table.columns && <thead><tr>{table.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>}
        <tbody>{table.rows.map(({ cells }, i) => (
          <tr key={i}>{cells.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
        ))}</tbody>
      </table>
      {table.footer && <p>{table.footer}</p>}
    </div>
  );
}

export function Figure({ src, table, alt }) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const title = alt || t('Illustration for the listening passage');
  return (
    <div className="document-figure">
      {table && <DataTable table={table} />}
      <button type="button" onClick={() => setOpen(true)} aria-label={t('Enlarge original')}>
        {!table && <img src={src} alt={title} />}
        <span>⤢ {t('Enlarge original')}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="document-zoom"><img src={src} alt={title} /></div>
      </Modal>
    </div>
  );
}

export function Passage({ passage }) {
  const t = useTranslation();
  const [index, setIndex] = useState(0);
  const docs = passageDocuments(passage);
  const doc = docs[index] || docs[0];
  const images = passage.images || (passage.image ? [passage.image] : []);
  const alt = passage.imageAlt || t('Reading passage');
  return (
    <div className="passage-docs">
      {passage.kind && <span className="eyebrow">{passage.kind}</span>}
      {docs.length > 1 && <div className="document-tabs">
        {docs.map((d, i) => <Button key={i} size="sm" variant={doc === d ? 'primary' : 'quiet'}
          aria-pressed={doc === d} onClick={() => setIndex(i)}>{d.title || t('Document {0}', [i + 1])}</Button>)}
      </div>}
      {doc?.blocks.map((b, i) => b.type === 'table'
        ? <DataTable key={i} table={b} />
        : <p key={i}>{b.text}</p>)}
      {doc?.original?.src && <Figure key={doc.original.src} src={doc.original.src} alt={alt} />}
      {images.map(src => <Figure key={src} src={src} alt={alt} />)}
    </div>
  );
}
