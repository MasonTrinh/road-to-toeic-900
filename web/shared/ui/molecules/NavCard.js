'use client';

import Link, { useLinkStatus } from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { Progress } from '@/shared/ui/atoms/Progress';

const leadIcons = {
  '📘': 'book',
  '🗂': 'cards',
  '🎮': 'game',
  '🖼': 'image',
  '✍️': 'pen',
  '🧩': 'exam',
  '🎧': 'headphones',
  '📋': 'list',
  '✏️': 'pen',
  '🔁': 'pen',
};

/** Link status also covers the first visit while its route code is downloading. */
function NavigationContent({ children }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {children}
      {pending && (
        <span className="nav-card-pending" role="status" aria-busy="true">
          <span className="visually-hidden">Opening activity</span>
        </span>
      )}
    </>
  );
}

/**
 * Navigation card, used for both the lesson list and the activity list of a lesson.
 * `lead` is the lesson number or an icon. `eyebrow` (above the title) and `action` (looks like a button; the whole card
 * is the link) are for the one card that stands out in a list.
 */
export function NavCard({
  href,
  lead,
  leadBrand,
  title,
  meta,
  trailing,
  percent,
  empty,
  art,
  tone = 'mint',
  artLayout = 'banner',
  className: extraClass = '',
  eyebrow,
  action,
}) {
  const body = (
    <>
      {art ? (
        <span className="nav-card-art">
          {art}
          <span className="nav-art-label">{trailing || (lead && <span className="badge">{lead}</span>)}</span>
          <span className="nav-art-arrow" aria-hidden="true">
            ↗
          </span>
        </span>
      ) : (
        <span className={`lead-slot ${leadBrand ? 'brand' : ''}`} aria-hidden="true">
          {leadIcons[lead] ? <Icon name={leadIcons[lead]} /> : lead}
        </span>
      )}
      <span className="body">
        {eyebrow && <span className="nav-card-eyebrow">{eyebrow}</span>}
        <span className="title">{title}</span>
        <span className="meta">{meta}</span>
        {percent != null && <Progress percent={percent} size="sm" />}
      </span>
      {action && <span className="btn btn-primary nav-card-action">{action}</span>}
      {!art &&
        (trailing ??
          (href && (
            <span className="chevron" aria-hidden="true">
              ›
            </span>
          )))}
    </>
  );

  const className = `nav-card ${art ? `nav-illustrated nav-art-${artLayout} learning-tone-${tone}` : ''} ${extraClass}`;
  if (empty || !href) return <div className={`${className} nav-card-empty`}>{body}</div>;
  // prefetch: fetch the whole page while the card is on screen, so a tap opens it with no route loading screen.
  return (
    <Link className={className} href={href} prefetch>
      <NavigationContent>{body}</NavigationContent>
    </Link>
  );
}
