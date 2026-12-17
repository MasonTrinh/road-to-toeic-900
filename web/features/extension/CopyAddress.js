'use client';

// The address Chrome keeps for its own pages. Websites cannot open chrome:// links, so the learner copies it.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';

export const EXTENSIONS_ADDRESS = 'chrome://extensions';

export function CopyAddress() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(EXTENSIONS_ADDRESS);
    setCopied(true);
  }

  return (
    <div className="copy-address">
      <code>{EXTENSIONS_ADDRESS}</code>
      <Button size="sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
    </div>
  );
}
