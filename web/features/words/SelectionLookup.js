'use client';

// Select 1–4 English words on any study screen → "Save word" button below them → lookup card.
// Looking up and saving need Google sign-in. Off in the exam room.

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { findLessonWord } from '@/api/resources/vocabulary';
import { lookupWord } from '@/api/resources/words';
import { useResource } from '@/api/hooks/useResource';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { errorKind } from '@/api/errors';
import { Button } from '@/shared/ui/atoms/Button';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { Speak } from '@/shared/ui/molecules/Speak';
import { Modal } from '@/shared/ui/organisms/Modal';
import { lookupText, sentenceAround, wordId } from '@road-to-toeic/shared/words.js';

// Selections here are ignored: inputs, navigation bars, dialogs and the lookup card itself.
const IGNORED = 'input, textarea, nav, .workspace-bar, .word-card, dialog';

function readSelection() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return null;
  const node = selection.anchorNode;
  const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  if (!element || element.closest(IGNORED)) return null;
  const text = lookupText(selection.toString());
  if (!text) return null;
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const block = element.closest('p, li, td, h1, h2, h3, button, div') || element;
  return {
    text,
    sentence: sentenceAround(block.textContent, text),
    // Below the text: phones show the copy/paste menu above it.
    top: rect.bottom + 8,
    left: Math.max(8, Math.min(rect.left, window.innerWidth - 140)),
  };
}

export function SelectionLookup() {
  const t = useTranslation();
  const pathname = usePathname() || '/';
  const disabled = pathname.startsWith('/exam');
  const [picked, setPicked] = useState(null);
  const [query, setQuery] = useState(null);

  useEffect(() => {
    if (disabled) return undefined;
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      // Wait until the user finishes dragging the selection.
      timer = setTimeout(() => setPicked(readSelection()), 300);
    };
    const hide = () => setPicked(null);
    document.addEventListener('selectionchange', refresh);
    window.addEventListener('scroll', hide, true);
    return () => {
      clearTimeout(timer);
      setPicked(null);
      document.removeEventListener('selectionchange', refresh);
      window.removeEventListener('scroll', hide, true);
    };
  }, [disabled]);

  const close = useCallback(() => setQuery(null), []);

  return (
    <>
      {picked && !query && createPortal(
        <Button
          variant="primary"
          size="sm"
          className="word-pick"
          style={{ top: picked.top, left: picked.left }}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => { setQuery(picked); setPicked(null); window.getSelection().removeAllRanges(); }}
        >
          + {t('Save word')}
        </Button>,
        document.body,
      )}
      <Modal open={Boolean(query)} onClose={close} title={t('New word')}>
        {query && <WordCard key={query.text + query.sentence} query={query} onDone={close} />}
      </Modal>
    </>
  );
}

function WordCard({ query, onDone }) {
  const t = useTranslation();
  const { anonymous, signIn } = useAuth();
  const { progress, setStar, saveWord } = useProgress();
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const { data: entry, error, reload } = useResource(() => lookupWord(query.text, query.sentence), [query.text, query.sentence], { enabled: !anonymous });

  if (anonymous) {
    return (
      <div className="word-card">
        <p>{t('Sign in with Google to look up and save words.')}</p>
        <Button variant="primary" onClick={signIn}>{t('Sign in with Google')}</Button>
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
        {[['UK', entry.ipa.uk, entry.voice?.uk, 'en-GB'], ['US', entry.ipa.us, entry.voice?.us, 'en-US']].map(([accent, ipa, src, lang]) => (
          <div key={accent}>
            <Speak text={entry.word} src={src} lang={lang} label={`${accent}: ${entry.word}`} />
            <span><b>{accent}</b> <span className="ipa">{ipa}</span></span>
          </div>
        ))}
      </div>
      <p className="word-meaning">{entry.meaningVi}</p>
      <blockquote className="word-example">{entry.example.en}<span>{entry.example.vi}</span></blockquote>
      {saved ? <p role="status">{t(saved)}</p> : null}
      <div className="word-actions">
        {mine
          ? <Button variant="quiet" onClick={() => { saveWord(id, null); setSaved('Removed from My words.'); }}>{t('Remove')}</Button>
          : !saved && <Button variant="primary" onClick={save} disabled={saving}>{t('Save')}</Button>}
        <Button onClick={onDone}>{t('Close')}</Button>
      </div>
    </div>
  );
}

/** Placeholder shaped like the real card, so the box does not jump when the meaning arrives. */
function WordCardSkeleton({ text }) {
  return (
    <div className="word-card">
      <LoadingBlock label="Looking up the word">
        <div className="word-head"><strong>{text}</strong></div>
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
