'use client';

import Link from 'next/link';

/**
 * Trail of parent screens above a page title. Every item but the last is a link (`href`) or a
 * text button (`onClick`, for screens that switch state on one URL); the last is the current page.
 * On a phone only the nearest parent shows, as "‹ parent".
 * @param {{items: {label: string, href?: string, onClick?: Function}[], className?: string}} props
 * @returns {JSX.Element} The breadcrumb nav.
 */
export function Breadcrumbs({ items, className = '' }) {
  const last = items.length - 1;
  return (
    <nav aria-label="Breadcrumb" className={`crumbs ${className}`.trim()}>
      <ol>
        {items.map((item, i) => (
          <li key={`${i}-${item.label}`} className={i === last - 1 ? 'crumb-parent' : undefined}>
            {i === last ? (
              <span aria-current="page">{item.label}</span>
            ) : item.href ? (
              <Link href={item.href} className="crumb-link" prefetch>
                {item.label}
              </Link>
            ) : (
              <button type="button" className="crumb-link" onClick={item.onClick}>
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
