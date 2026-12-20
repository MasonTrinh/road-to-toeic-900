'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Progress } from '@/shared/ui/atoms/Progress';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';
import { LessonSkeleton } from '@/features/lesson/components/LessonSkeleton';
import { Flashcard } from './components/Flashcard';
import { SwipeFlashcard } from './components/SwipeFlashcard';
import { notKnownYet } from './rules/filters';

// `slug` is the Day being studied; without it the deck is the learner's saved words (no Day page, no images).
/** Flashcards of a Day, or of the learner's saved words without `slug`. */
export function CardsScreen({ slug, day }) {
  const t = useTranslation();
  const { progress: state, ready, setVocab, setStar, resetVocab } = useProgress();
  const restart = () => resetVocab(day.vocabulary.map((w) => w.id));
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);

  // This session's deck: words not marked "known" are still to learn.
  const deck = useMemo(() => notKnownYet(day.vocabulary, state.vocab), [day.vocabulary, state.vocab]);

  const total = day.vocabulary.length;
  const known = total - deck.length;
  const card = deck[cursor % Math.max(deck.length, 1)];
  const starred = Boolean(card && state.star[card.id]);

  const mark = useCallback(
    (status) => {
      if (!card) return;
      setFlipped(false);
      // Marking "known" removes the card, so keeping the cursor already shows the next one.
      setVocab(card.id, status);
      if (status !== 'known') setCursor((c) => c + 1);
    },
    [card, setVocab],
  );

  const toggleStar = useCallback(() => {
    if (card) setStar(card.id, !state.star[card.id]);
  }, [card, state.star, setStar]);

  // Keyboard shortcuts: dragging with a mouse on desktop is tiring.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') mark('unknown');
      else if (e.key === 'ArrowRight') mark('known');
      else if (e.key === 's' || e.key === 'S') toggleStar();
      else if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mark, toggleStar]);

  if (!ready) {
    return <LessonSkeleton blocks={1} />;
  }

  return (
    <>
      <PageHeader
        crumbs={
          slug
            ? dayCrumbs(t, slug, day, { label: t('Flashcards') })
            : [{ label: t('Vocabulary'), href: '/vocabulary' }, { label: t('Flashcards') }]
        }
        title={t('Flashcards')}
        subtitle={
          slug
            ? t('Recall the meaning from the word and IPA on the front. Flip to see the meaning and image.')
            : t('Recall the meaning from the word and IPA on the front. Flip to see the meaning.')
        }
      >
        <div style={{ marginTop: 'var(--space-5)' }}>
          <Progress percent={(known / total) * 100} label={t('{0} / {1} Known', [known, total])} />
        </div>
        <p className="caption flashcard-keyboard-hint" style={{ marginTop: 'var(--space-3)' }}>
          <kbd>Space</kbd> {t('flip ·')} <kbd>←</kbd> {t('To learn ·')} <kbd>→</kbd> {t('Known ·')} <kbd>S</kbd>{' '}
          {t('star')}
        </p>
      </PageHeader>

      {deck.length === 0 ? (
        <Card className="stack" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
          <div style={{ fontSize: 'var(--text-4xl)' }}>🎉</div>
          <h3>
            {t('You have reviewed all')} {total} {t('words')}
          </h3>
          <p className="section-lead" style={{ margin: '0 auto' }}>
            {t('Known cards are hidden, so you can bring them back for review later.')}
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Button variant="primary" onClick={restart}>
              {t('↺ Review all words')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="flashcard-stage">
          <p className="caption flashcard-touch-hint">{t('Swipe left to keep learning · right for known')}</p>
          <SwipeFlashcard cardId={card.id} onMark={mark}>
            <Flashcard
              card={card}
              flipped={flipped}
              starred={starred}
              onFlip={() => setFlipped((f) => !f)}
              onToggleStar={toggleStar}
            />
          </SwipeFlashcard>

          <div className="row" style={{ justifyContent: 'center' }}>
            <Button variant="danger" onClick={() => mark('unknown')}>
              {t('← Still learning')}
            </Button>
            <Button variant="success" onClick={() => mark('known')}>
              {t('Known →')}
            </Button>
          </div>

          <div className="row" style={{ justifyContent: 'center' }}>
            <Button variant="quiet" size="sm" onClick={restart}>
              {t('↺ Review all words')}
            </Button>
            <span className="caption">
              {slug ? (
                <>
                  {t('Known cards are hidden. Star words you want to review, then find them in the')}{' '}
                  <Link href={`/day/${slug}/vocab`}>{t('vocabulary list')}</Link>.
                </>
              ) : (
                t('Known cards are hidden. Star words you want to review.')
              )}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
