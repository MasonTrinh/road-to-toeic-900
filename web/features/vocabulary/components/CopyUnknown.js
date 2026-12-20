'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// Copies the list of words not yet learned to the clipboard.
//
// The list comes from the learner's current state, including changes not yet
// synced and guest progress that only exists in the browser.
//
// It lives in features/vocabulary because it knows the shape of a word (word,
// meaningVi), which shared/ui must not.

import { Icon } from '@/shared/ui/atoms/Icon';
import { Button } from '@/shared/ui/atoms/Button';
import { useState } from 'react';

const ICON_SIZE = 16;

export function CopyUnknown({ words }) {
  const t = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!words.length) return null;

  const copy = async () => {
    const text = words.map((w) => `${w.word} — ${w.meaningVi}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button variant="quiet" size="sm" onClick={copy}>
      <Icon name="list" size={ICON_SIZE} />
      {copied ? t('✓ Copied') : t('Copy {0} words to learn', [words.length])}
    </Button>
  );
}
