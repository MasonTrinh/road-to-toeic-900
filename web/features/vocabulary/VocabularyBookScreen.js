'use client';

// Cross-lesson vocabulary book: review starred words, words to revise, your own saved words or
// every word, and play games on exactly those. Data comes from useVocabularyBook.
// Starred and All read one page per click. Searching or playing needs every word of the tab, so it reads them all
// and pages through the matches here.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { errorKind } from '@/adapters/errors';
import { useTranslation } from '@/features/language/LanguageProvider';
import { VocabularyGames } from '@/features/game/GameScreen';
import { Button } from '@/shared/ui/atoms/Button';
import { Input } from '@/shared/ui/atoms/Input';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { usePageSize } from '@/shared/ui/hooks/usePageSize';
import { filterVocabulary, isKnown } from './rules/filters';
import { ALL, MINE, STARRED, tabFromSource } from './rules/savedWords';
import { useVocabularyBook } from './useVocabularyBook';
import { VocabRow } from './components/VocabRow';
import { VocabTableSkeleton } from './components/VocabTableSkeleton';

export function VocabularyBookScreen() {
  const t = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const sourceParam = useSearchParams().get('source');
  const source = tabFromSource(sourceParam);
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = usePageSize(6, 3);
  const searching = query.trim() !== '';
  // Pages come from the server one at a time, unless the screen needs every word (My words always has them).
  const serverPages = source !== MINE && !searching && !playing;
  const { ready, error, reload, words, total, progress, setStar, setVocab, saveWord } = useVocabularyBook(source, {
    page,
    pageSize,
    wholeList: !serverPages,
  });
  const [removed, setRemoved] = useState(null);
  useEffect(() => setPage(0), [query, source, pageSize]);
  useEffect(() => setRemoved(null), [source]);

  // Replace, not push: Back from the cards page must land on this tab, not step through tab switches.
  function setSource(id) {
    router.replace(`${pathname}?source=${id}`, { scroll: false });
  }

  function remove(word) {
    setRemoved({ id: word.id, entry: progress.word[word.id] });
    saveWord(word.id, null);
  }

  const rows = useMemo(
    () =>
      serverPages
        ? words
        : filterVocabulary(words, { vocabState: progress.vocab, starState: progress.star, query, filter: 'all' }),
    [serverPages, words, progress, query],
  );
  const rowCount = serverPages ? total : rows.length;
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rowCount / pageSize) - 1));
  const rowsOnPage = serverPages ? rows : rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const sources = [
    [STARRED, t('★ Starred')],
    [ALL, t('All')],
    [MINE, t('My words')],
  ];
  const day = useMemo(() => ({ title: t('Vocabulary'), vocabulary: words }), [words, t]);

  if (playing && ready) {
    return (
      <VocabularyGames
        day={day}
        ready
        progress={progress}
        setVocab={setVocab}
        setStar={setStar}
        subtitle={t('Listen, spell, and match the words from all your lessons.')}
        onExit={() => setPlaying(false)}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={t('All lessons')}
        title={t('Vocabulary')}
        subtitle={t('Review starred words, or play games across every lesson.')}
      >
        <div className="row" style={{ marginTop: 'var(--space-4)' }}>
          <Button variant="primary" disabled={!ready || total < 1 || playing} onClick={() => setPlaying(true)}>
            {t('Play games')} {ready && total ? `(${total})` : ''}
          </Button>
          {ready && source === MINE && words.length > 0 && (
            <Button href="/vocabulary/cards">{t('Study as flashcards ({0})', [words.length])}</Button>
          )}
        </div>
      </PageHeader>

      <div className="row vocab-toolbar" style={{ marginBottom: 'var(--space-4)' }}>
        <Input
          type="search"
          placeholder={t('Search words, meanings, or IPA…')}
          value={query}
          aria-label={t('Search words, meanings, or IPA…')}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        {sources.map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={source === id ? 'primary' : 'quiet'}
            aria-pressed={source === id}
            onClick={() => setSource(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      {removed && (
        <div className="undo-bar" role="status">
          <span>{t('Removed “{0}”.', [removed.entry.word])}</span>
          <Button
            size="sm"
            onClick={() => {
              saveWord(removed.id, removed.entry);
              setRemoved(null);
            }}
          >
            {t('Undo')}
          </Button>
        </div>
      )}
      {!ready && <VocabTableSkeleton rows={pageSize} />}
      {ready && error && <InlineError what="Could not load the words." kind={errorKind(error)} onRetry={reload} />}

      {ready && !error && source === MINE && !words.length && (
        <div className="empty-state">
          <h3>{t('No saved words yet')}</h3>
          <p>
            {t('Select an English word in any lesson, then press “Save word” to see its meaning and keep it here.')}
          </p>
        </div>
      )}

      {ready && !error && !(source === MINE && !words.length) && (
        <>
          <div className="table-wrap vocab-table">
            <table>
              <thead>
                <tr>
                  <th className="col-star">
                    <span aria-label={t('Star')} title={t('Star')}>
                      ★
                    </span>
                  </th>
                  <th>{t('Word')}</th>
                  <th>UK</th>
                  <th>US</th>
                  <th>{t('Meaning')}</th>
                  <th>{t('Status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rowsOnPage.map((word) => {
                  const known = isKnown(progress.vocab, word.id);
                  const starred = Boolean(progress.star[word.id]);
                  return (
                    <VocabRow
                      key={word.id}
                      word={word}
                      showNo={false}
                      known={known}
                      starred={starred}
                      onToggleKnown={() => setVocab(word.id, known ? 'unknown' : 'known')}
                      onToggleStar={() => setStar(word.id, !starred)}
                      onRemove={word.own ? () => remove(word) : undefined}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && (
            <p className="section-lead" style={{ marginTop: 'var(--space-4)' }}>
              {t(
                source === STARRED
                  ? 'No starred words yet. Click ★ here or press S while studying flashcards.'
                  : 'No matching words.',
              )}
            </p>
          )}
          <Pagination page={currentPage} total={rowCount} pageSize={pageSize} onChange={setPage} />
        </>
      )}
    </>
  );
}
