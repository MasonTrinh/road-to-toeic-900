'use client';

// Pick a TEST, then take all of it or a single Part.
//
// A TOEIC test is 200 questions in one sitting: Listening (Parts 1-4) then straight
// into Reading (Parts 5-7). "Take full test" runs exactly like that.
//
// Single Parts are still allowed because this is a practice app: nobody can sit two
// hours every time, and learners are usually weak at one specific Part. A single
// Part keeps that Part's rules.

import { useEffect, useRef, useState } from 'react';
import { Select } from '@/shared/ui/atoms/Select';
import { Input } from '@/shared/ui/atoms/Input';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { LearningArt } from '@/shared/ui/atoms/LearningArt';
import { Card } from '@/shared/ui/atoms/Card';
import { SECTIONS } from '@road-to-toeic/shared/exam/parts.js';
import { clock } from '../rules/clock';

/** Tests per page: two rows of four. */
export const PAGE_SIZE = 8;

/**
 * Catalog of tests; opening one shows its card. The opened test id lives in the parent so its header can show the way back.
 * @param {{papers: object[], history: object[], selected: string, paperState: 'ready'|'failed'|'loading',
 *   onSelect: (id: string) => void, onStart: (only: ?number) => void}} props - `paperState` is about the opened test:
 *   its questions are read when it is opened, and it can be started once they are there
 * @returns {JSX.Element} The picker.
 */
export function ExamPicker({ papers, history, selected, paperState, onSelect, onStart }) {
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(0);
  const paper = papers?.find((item) => item.id === selected);
  const years = [...new Set((papers || []).map((item) => item.year).filter(Boolean))].sort((a, b) => b - a);
  const normalize = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase();
  const filtered = (papers || []).filter(
    (item) =>
      (!year || String(item.year) === year) &&
      normalize(`${item.title} ${item.year || ''}`).includes(normalize(query.trim())),
  );
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1));
  if (!papers?.length) {
    return <p className="caption">No tests available yet.</p>;
  }

  return (
    <div className="exam-picker">
      {paper ? (
        <>
          <PaperCard paper={paper} history={history} paperState={paperState} onStart={onStart} />
        </>
      ) : (
        <>
          <div className="exam-catalog-toolbar">
            <label className="exam-catalog-search">
              <span className="caption">Find a test</span>
              <Input
                type="search"
                value={query}
                placeholder="Search by test number or year…"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
              />
            </label>
            {years.length > 0 && (
              <label>
                <span className="caption">Year</span>
                <Select
                  value={year}
                  aria-label="Year"
                  onChange={(event) => {
                    setYear(event.target.value);
                    setPage(0);
                  }}
                >
                  <option value="">All years</option>
                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </label>
            )}
          </div>
          <p className="caption" role="status">
            {filtered.length === 1 ? '1 test' : `${filtered.length} tests`}
          </p>
          {filtered.length ? (
            <div className="exam-catalog-grid">
              {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map((item) => (
                <Card key={item.id} className="exam-catalog-card">
                  <div className="exam-catalog-card-top">
                    <h2>{item.title}</h2>
                    {item.year && <Badge>{item.year}</Badge>}
                  </div>
                  <p className="caption">
                    {item.total} questions · {clock(item.seconds)}
                  </p>
                  <p className="caption">Full test or individual parts</p>
                  <LastScore history={history} paperId={item.id} only={null} />
                  <Button size="sm" onClick={() => onSelect(item.id)} aria-label={`View test: ${item.title}`}>
                    View test <span aria-hidden="true">→</span>
                  </Button>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="exam-catalog-empty">
              <h2>No matching tests</h2>
              <p className="caption">Try another name or clear the filters.</p>
              <Button
                size="sm"
                onClick={() => {
                  setQuery('');
                  setYear('');
                  setPage(0);
                }}
              >
                Clear filters
              </Button>
            </Card>
          )}
          {filtered.length > PAGE_SIZE && (
            <Pagination page={currentPage} total={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}

/**
 * One test: take it all, or one Part at a time. The buttons work once the paper is there, so the press that starts
 * the test is also the one that lets the browser play its audio.
 * @param {{paper: object, history: object[], paperState: string, onStart: (only: ?number) => void}} props - `paper` is
 *   the summary from the list
 * @returns {JSX.Element} The card.
 */
function PaperCard({ paper, history, paperState, onStart }) {
  const isReady = paperState === 'ready';
  const title = useRef(null);
  useEffect(() => {
    title.current?.focus();
  }, [paper.id]);
  return (
    <Card className="paper">
      <div className="paper-head">
        <div>
          <h2 className="paper-title" ref={title} tabIndex={-1}>
            {paper.title}
          </h2>
          {paper.year && <Badge>{paper.year}</Badge>}
          <p className="caption">
            {paper.total} questions · {clock(paper.seconds)}
          </p>
        </div>
        <Button variant="primary" size="sm" disabled={!isReady} onClick={() => onStart(null)}>
          {paperState === 'loading' ? 'Getting the test…' : 'Take full test'}
        </Button>
      </div>

      <LastScore history={history} paperId={paper.id} only={null} />

      {SECTIONS.map((s) => {
        const parts = paper.parts.filter((p) => p.section === s.kind);
        if (!parts.length) return null;
        const count = parts.reduce((n, p) => n + p.count, 0);
        return (
          <div key={s.kind} className="paper-sections">
            <div className={`exam-group-art learning-tone-${s.kind === 'listening' ? 'lilac' : 'peach'}`}>
              <LearningArt kind={s.kind === 'listening' ? 'headphones' : 'book'} />
              <span className="exam-group-title">
                {s.label} · {count} questions
              </span>
            </div>
            {parts.map((p) => (
              <PartRow key={p.part} part={p} history={history} paperId={paper.id} isReady={isReady} onStart={onStart} />
            ))}
          </div>
        );
      })}
    </Card>
  );
}

/**
 * One Part of a test, can be taken on its own.
 * @param {{part: object, history: object[], paperId: string, isReady: boolean, onStart: (only: number) => void}} props -
 *   `isReady` is false until the paper is there
 * @returns {JSX.Element} The row.
 */
function PartRow({ part, history, paperId, isReady, onStart }) {
  return (
    <div className="paper-section">
      <div className="paper-section-main">
        <div className="exam-row-head">
          <b>{`Part ${part.part} · ${part.label}`}</b>
          <Badge>
            {part.count} questions · {clock(part.seconds)}
          </Badge>
        </div>
        <LastScore history={history} paperId={paperId} only={part.part} />
      </div>
      <Button size="sm" disabled={!isReady} onClick={() => onStart(part.part)}>
        Take this part
      </Button>
    </div>
  );
}

/** Score of the latest attempt at exactly this item. Renders nothing if there is none. */
function LastScore({ history, paperId, only }) {
  const last = (history || [])
    .filter((a) => a.paperId === paperId && (a.only ?? null) === only)
    .sort((a, b) => b.id.localeCompare(a.id))[0];
  if (!last) return null;

  const when = new Date(last.id);
  return (
    <p className="caption">
      Last attempt:{' '}
      <b>
        {last.correct}/{last.total} correct
      </b>{' '}
      · {when.toLocaleDateString('en-GB')} {when.toLocaleTimeString('en-GB', { timeStyle: 'short' })}
    </p>
  );
}
