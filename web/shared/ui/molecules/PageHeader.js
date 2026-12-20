'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { Breadcrumbs } from './Breadcrumbs';

/**
 * Header of a screen: eyebrow + title + subtitle. `compact` (work screens) makes one line:
 * the title, with eyebrow and subtitle joined into one small meta text beside it.
 * `crumbs` (a trail of parent screens) replaces the eyebrow with breadcrumbs.
 * @param {{eyebrow?: string, crumbs?: {label: string, href?: string, onClick?: Function}[], title: string, subtitle?: string, compact?: boolean, children?: any}} props
 * @returns {JSX.Element} The header.
 */
export function PageHeader({ eyebrow, crumbs, title, subtitle, compact, children }) {
  const t = useTranslation();
  if (compact) {
    const meta = [crumbs ? null : eyebrow, subtitle].filter(Boolean).map(t).join(' · ');
    const head = (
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
    return crumbs ? (
      <div className="page-head-stack">
        <Breadcrumbs items={crumbs} />
        {head}
      </div>
    ) : (
      head
    );
  }
  return (
    <header className="page-head">
      {crumbs ? <Breadcrumbs items={crumbs} /> : eyebrow && <span className="eyebrow">{t(eyebrow)}</span>}
      <h1>{t(title)}</h1>
      {subtitle && <p className="subtitle">{t(subtitle)}</p>}
      {children}
    </header>
  );
}
