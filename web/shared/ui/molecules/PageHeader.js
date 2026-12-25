'use client';

import { Breadcrumbs } from './Breadcrumbs';
import { ChickSays } from './ChickSays';

/**
 * Header of a screen: eyebrow + title + subtitle. `compact` (work screens) makes one line:
 * the title, with eyebrow and subtitle joined into one small meta text beside it.
 * `crumbs` (a trail of parent screens) replaces the eyebrow with breadcrumbs.
 * `chick` puts the chicken and its line at the right of the full header: `{ pose, line }` as in ChickSays.
 * @param {{eyebrow?: string, crumbs?: {label: string, href?: string, onClick?: Function}[], title: string, subtitle?: string, compact?: boolean,
 *   chick?: {pose: string, line: string}, children?: any}} props
 * @returns {JSX.Element} The header.
 */
export function PageHeader({ eyebrow, crumbs, title, subtitle, compact, chick, children }) {
  if (compact) {
    const meta = [crumbs ? null : eyebrow, subtitle].filter(Boolean).join(' · ');
    const head = (
      <header className="page-head page-head-compact">
        <h1 title={title}>{title}</h1>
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
    <header className={`page-head ${chick ? 'has-chick' : ''}`}>
      {crumbs ? <Breadcrumbs items={crumbs} /> : eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {subtitle && <p className="subtitle">{subtitle}</p>}
      {children}
      {chick && <ChickSays {...chick} place="left" />}
    </header>
  );
}
