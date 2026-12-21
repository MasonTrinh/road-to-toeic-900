'use client';

import Link from 'next/link';

/**
 * Button. Each screen should have exactly ONE variant="primary".
 * `size`: "md" (40px, default) or "sm" (32px). `variant`: default, primary, quiet, ghost, success, danger.
 * With `href` it renders a <Link>, otherwise a <button>.
 */
export function Button({ variant = 'default', size, as, href, className = '', children, ...props }) {
  const cls = [
    'btn',
    variant !== 'default' && `btn-${variant}`,
    size === 'sm' && 'btn-sm',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (href) return <Link className={cls} href={href} {...props}>{children}</Link>;
  const Tag = as || 'button';
  return <Tag className={cls} type={Tag === 'button' ? 'button' : undefined} {...props}>{children}</Tag>;
}
