'use client';

// The lookup card: the meaning of the selected words, with Save / Remove. Looking up and saving need Google
// sign-in, so a guest sees a sign-in prompt instead. Saving a word a lesson already has stars that word
// instead of adding a copy.

import { useState } from 'react';
import { errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { findLessonWord } from '@/adapters/resources/vocabulary';
import { lookupWord } from '@/adapters/resources/words';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { Speak } from '@/shared/ui/molecules/Speak';
import { wordId } from '@road-to-toeic/shared/words.js';

export function WordCard({ query, onDone }) {
  const { anonymous, signIn } = useAuth();
  const { progress, setStar, saveWord } = useProgress();
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const { data: entry, error, reload } = useResource(
    () => lookupWord(query.text, query.sentence),
    [query.text, query.sentence],
    { enabled: !anonymous },
  );

  if (anonymous) {
    return (
      <div className="word-card">
        <ChickSays pose="hello" line="signInToLookUp" place="right" />
        <p className="chick-line-plain">Sign in with Google to look up and save words.</p>
        <Button variant="primary" onClick={signIn}>
          Sign in with Google
        </Button>
      </div>
    );
  }
  if (error) {
    return (
      <div className="word-card">
        <InlineError what="Could not look up this word." kind={errorKind(error)} onRetry={reload} />
      </div>
    );
  }
  if (!entry) return <WordCardSkeleton text={query.text} />;

  const id = wordId(entry.word);
  const mine = Boolean(progress.word?.[id]);

  async function save() {
    setSaving(true);
    const lessonId = await findInLessons(entry.word);
    if (lessonId) {
      setStar(lessonId, true);
      setSaved('This word is already in your lessons, so it was starred.');
    } else {
      saveWord(id, { ...entry, context: query.sentence, createdAt: new Date().toISOString() });
      setSaved('Saved to My words.');
    }
    setSaving(false);
  }

  return (
    <div className="word-card">
      <div className="word-head">
        <strong>{entry.word}</strong>
        <span className="word-pos">{entry.pos}</span>
      </div>
      <div className="word-voices">
        {[
          ['UK', entry.ipa.uk, entry.voice?.uk, 'en-GB'],
          ['US', entry.ipa.us, entry.voice?.us, 'en-US'],
        ].map(([accent, ipa, src, lang]) => (
          <div key={accent}>
            <Speak text={entry.word} src={src} lang={lang} label={`${accent}: ${entry.word}`} />
            <span>
              <b>{accent}</b> <span className="ipa">{ipa}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="word-meaning">{entry.meaningVi}</p>
      <blockquote className="word-example">
        {entry.example.en}
        <span>{entry.example.vi}</span>
      </blockquote>
      {saved ? <p role="status">{saved}</p> : null}
      <div className="word-actions">
        {mine ? (
          <Button
            variant="quiet"
            onClick={() => {
              saveWord(id, null);
              setSaved('Removed from My words.');
            }}
          >
            Remove
          </Button>
        ) : (
          !saved && (
            <Button variant="primary" onClick={save} disabled={saving}>
              Save
            </Button>
          )
        )}
        <Button onClick={onDone}>Close</Button>
      </div>
    </div>
  );
}

/** Placeholder shaped like the real card, so the box does not jump when the meaning arrives. */
function WordCardSkeleton({ text }) {
  return (
    <div className="word-card">
      <LoadingBlock label="Looking up the word">
        <div className="word-head">
          <strong>{text}</strong>
        </div>
        <div className="word-voices">
          <Skeleton width={150} height={44} radius={12} />
          <Skeleton width={150} height={44} radius={12} />
        </div>
        <Skeleton width="55%" height={20} />
        <Skeleton height={70} radius={12} />
        <div className="word-actions">
          <Skeleton width={76} height={44} radius={12} />
          <Skeleton width={76} height={44} radius={12} />
        </div>
      </LoadingBlock>
    </div>
  );
}

/** This word's id if a lesson already has it, so it gets starred instead of duplicated. If unreadable, treat as absent. */
async function findInLessons(word) {
  try {
    return (await findLessonWord(word))?.id || null;
  } catch (e) {
    console.warn('[words] không tìm được từ trong bài học:', e.message);
    return null;
  }
}
