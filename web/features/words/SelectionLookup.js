'use client';

// Select 1–4 English words on any study screen → "Save word" button below them → lookup card.
// Looking up and saving need Google sign-in. Off in the exam room.

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Modal } from '@/shared/ui/organisms/Modal';
import { lookupText, sentenceAround } from '@road-to-toeic/shared/words.js';
import { WordCard } from './WordCard';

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
