'use client';

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { SegmentedControl } from '@/shared/ui/molecules/SegmentedControl';
import { Modal } from '@/shared/ui/organisms/Modal';
import { passageDocuments } from '../exercises/documents';

function DataTable({ table }) {
  return (
    <div className="document-table" tabIndex={0}>
      <table>
        {table.caption && <caption>{table.caption}</caption>}
        {table.columns && (
          <thead>
            <tr>
              {table.columns.map((column, i) => (
                <th key={i} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {table.rows.map(({ cells }, i) => (
            <tr key={i}>
              {cells.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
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
        {table && <span>⤢ {t('Enlarge original')}</span>}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="document-zoom">
          <img src={src} alt={title} />
        </div>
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
      {docs.length > 1 && (
        <div className="document-tabs">
          <SegmentedControl
            aria-label={t('Reading passage')}
            value={String(docs.indexOf(doc))}
            onChange={(value) => setIndex(Number(value))}
            items={docs.map((entry, i) => ({ value: String(i), label: entry.title || t('Document {0}', [i + 1]) }))}
          />
        </div>
      )}
      {doc?.blocks.map((block, i) =>
        block.type === 'table' ? <DataTable key={i} table={block} /> : <p key={i}>{block.text}</p>,
      )}
      {doc?.original?.src && <Figure key={doc.original.src} src={doc.original.src} alt={alt} />}
      {images.map((src) => (
        <Figure key={src} src={src} alt={alt} />
      ))}
    </div>
  );
}
