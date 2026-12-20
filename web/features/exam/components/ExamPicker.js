'use client';

import { useLanguage, useTranslation } from '@/features/language/LanguageProvider';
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
import { SECTIONS } from '../rules/parts';
import { clock } from '../rules/clock';

/** Tests per page: two rows of four. */
const PAGE_SIZE = 8;

/**
 * Catalog of tests; opening one shows its card. The opened test id lives in the parent so its header can show the way back.
 * @param {{papers: object[], history: object[], selected: string, onSelect: (id: string) => void, onStart: Function}} props
 * @returns {JSX.Element} The picker.
 */
export function ExamPicker({ papers, history, selected, onSelect, onStart }) {
  const t = useTranslation();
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
      normalize(`${t(item.title)} ${item.year || ''}`).includes(normalize(query.trim())),
  );
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1));
  if (!papers?.length) {
    return <p className="caption">{t('No tests available yet.')}</p>;
  }

  return (
    <div className="exam-picker">
      {paper ? (
        <>
          <PaperCard paper={paper} history={history} onStart={onStart} />
        </>
      ) : (
        <>
          <div className="exam-catalog-toolbar">
            <label className="exam-catalog-search">
              <span className="caption">{t('Find a test')}</span>
              <Input
                type="search"
                value={query}
                placeholder={t('Search by test number or year…')}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
              />
            </label>
            {years.length > 0 && (
              <label>
                <span className="caption">{t('Year')}</span>
                <Select
                  value={year}
                  aria-label={t('Year')}
                  onChange={(event) => {
                    setYear(event.target.value);
                    setPage(0);
                  }}
                >
                  <option value="">{t('All years')}</option>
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
            {filtered.length === 1 ? t('1 test') : t('{0} tests', [filtered.length])}
          </p>
          {filtered.length ? (
            <div className="exam-catalog-grid">
              {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map((item) => (
                <Card key={item.id} className="exam-catalog-card">
                  <div className="exam-catalog-card-top">
                    <h2>{t(item.title)}</h2>
                    {item.year && <Badge>{item.year}</Badge>}
                  </div>
                  <p className="caption">
                    {item.total} {t('questions')} · {clock(item.seconds)}
                  </p>
                  <p className="caption">{t('Full test or individual parts')}</p>
                  <LastScore history={history} paperId={item.id} only={null} />
                  <Button size="sm" onClick={() => onSelect(item.id)} aria-label={t('View test: {0}', [t(item.title)])}>
                    {t('View test')} <span aria-hidden="true">→</span>
                  </Button>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="exam-catalog-empty">
              <h2>{t('No matching tests')}</h2>
              <p className="caption">{t('Try another name or clear the filters.')}</p>
              <Button
                size="sm"
                onClick={() => {
                  setQuery('');
                  setYear('');
                  setPage(0);
                }}
              >
                {t('Clear filters')}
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

/** One test: take it all, or one Part at a time. */
function PaperCard({ paper, history, onStart }) {
  const t = useTranslation();
  const title = useRef(null);
  useEffect(() => {
    title.current?.focus();
  }, [paper.id]);
  return (
    <Card className="paper">
      <div className="paper-head">
        <div>
          <h2 className="paper-title" ref={title} tabIndex={-1}>
            {t(paper.title)}
          </h2>
          {paper.year && <Badge>{paper.year}</Badge>}
          <p className="caption">
            {paper.total} {t('questions ·')} {clock(paper.seconds)}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => onStart(paper.id, null)}>
          {t('Take full test')}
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
                {t(s.label)} · {count} {t('questions')}
              </span>
            </div>
            {parts.map((p) => (
              <PartRow key={p.part} part={p} history={history} paperId={paper.id} onStart={onStart} />
            ))}
          </div>
        );
      })}
    </Card>
  );
}

/** One Part of a test, can be taken on its own. */
function PartRow({ part, history, paperId, onStart }) {
  const t = useTranslation();
  return (
    <div className="paper-section">
      <div className="paper-section-main">
        <div className="exam-row-head">
          <b>{t('Part {0} · {1}', [part.part, t(part.label)])}</b>
          <Badge>
            {part.count} {t('questions ·')} {clock(part.seconds)}
          </Badge>
        </div>
        <LastScore history={history} paperId={paperId} only={part.part} />
      </div>
      <Button size="sm" onClick={() => onStart(paperId, part.part)}>
        {t('Take this part')}
      </Button>
    </div>
  );
}

/** Score of the latest attempt at exactly this item. Renders nothing if there is none. */
function LastScore({ history, paperId, only }) {
  const t = useTranslation();
  const { dateLocale } = useLanguage();
  const last = (history || [])
    .filter((a) => a.paperId === paperId && (a.only ?? null) === only)
    .sort((a, b) => b.id.localeCompare(a.id))[0];
  if (!last) return null;

  const when = new Date(last.id);
  return (
    <p className="caption">
      {t('Last attempt:')}{' '}
      <b>
        {last.correct}/{last.total} {t('correct')}
      </b>{' '}
      · {when.toLocaleDateString(dateLocale)} {when.toLocaleTimeString(dateLocale, { timeStyle: 'short' })}
    </p>
  );
}
