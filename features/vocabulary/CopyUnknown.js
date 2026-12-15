'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// Copies the list of words not yet learned to the clipboard.
//
// The list comes from the learner's current state, including changes not yet
// synced and guest progress that only exists in the browser.
//
// It lives in features/vocabulary because it knows the shape of a word (id, word,
// meaningVi), which shared/ui must not.

import { Icon } from '@/shared/ui/atoms/Icon';
import { useState } from 'react';

export function CopyUnknown({ words, daySlug }) {
  const t = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!words.length) return null;

  const copy = async () => {
    const text =
      t('Generate more quiz questions for {0}, using these words I am still learning:', [daySlug]) + '\n' +
      words.map((w) => `${w.id}  ${w.word} — ${w.meaningVi}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button className="btn btn-quiet btn-sm" onClick={copy} type="button">
      <Icon name="list" size={16} />{copied ? t('✓ Copied') : t('Copy {0} words to learn', [words.length])}
    </button>
  );
}
