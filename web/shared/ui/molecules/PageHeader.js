'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

/**
 * Header of a screen: eyebrow + title + subtitle. `compact` (work screens) makes one line:
 * the title, with eyebrow and subtitle joined into one small meta text beside it.
 * @param {{eyebrow?: string, title: string, subtitle?: string, compact?: boolean, children?: any}} props
 * @returns {JSX.Element} The header.
 */
export function PageHeader({ eyebrow, title, subtitle, compact, children }) {
  const t = useTranslation();
  if (compact) {
    const meta = [eyebrow, subtitle].filter(Boolean).map(t).join(' · ');
    return (
      <header className="page-head page-head-compact">
        <h1 title={t(title)}>{t(title)}</h1>
        {meta && (
          <span className="page-head-meta" title={meta}>
            {meta}
          </span>
        )}
        {children}
      </header>
    );
  }
  return (
    <header className="page-head">
      {eyebrow && <span className="eyebrow">{t(eyebrow)}</span>}
      <h1>{t(title)}</h1>
      {subtitle && <p className="subtitle">{t(subtitle)}</p>}
      {children}
    </header>
  );
}
