import chickenMark from '@/public/brand/chicken-mark.webp';

/** The owner's profiles, from them and their GitHub account. */
const PROFILES = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/mhoang0000/',
    icon: [
      // clean-code-ok: an icon path
      'M24 12.07C24 5.45 18.63.07 12 .07S0 5.45 0 12.07c0 5.99 4.39 10.96 10.13 11.86v-8.39H7.08v-3.47h3.05V9.43c0-3.',
      '01 1.79-4.67 4.53-4.67 1.31 0 2.69.24 2.69.24v2.95h-1.52c-1.49 0-1.95.93-1.95 1.87v2.25h3.32l-.53 3.47h-2.79v8',
      '.39C19.61 23.03 24 18.06 24 12.07z',
    ].join(''),
  },
  {
    label: 'GitHub',
    href: 'https://github.com/MasonTrinh',
    icon: [
      // clean-code-ok: an icon path
      'M12 .3a12 12 0 0 0-3.8 23.38c.6.12.82-.26.82-.58l-.01-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.3',
      '4-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-',
      '.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 ',
      '6.02 0c2.28-1.55 3.29-1.23 3.29-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.',
      '92.43.37.82 1.1.82 2.22l-.01 3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .3Z',
    ].join(''),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/hoang1211/',
    icon: [
      // clean-code-ok: an icon path
      'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9',
      ' 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm',
      '1.78 13.02H3.55V9h3.57v11.45Z',
    ].join(''),
  },
  {
    label: 'X',
    href: 'https://x.com/meanHoag',
    icon: [
      // clean-code-ok: an icon path
      'M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-',
      '6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z',
    ].join(''),
  },
];

const PAGES = [
  { label: 'Lessons', href: '/lessons' },
  { label: 'Exam room', href: '/exam' },
  { label: 'Vocabulary', href: '/vocabulary' },
  { label: 'Browser extension', href: '/guides/extension' },
];

/**
 * Footer: what this is, where to go, and how to reach its author.
 * @returns {JSX.Element} The footer.
 */
export function LandingFooter() {
  return (
    <footer className="lp-foot">
      <div className="lp-foot-note">
        <a className="lp-brand" href="#top">
          <img src={chickenMark.src} width="36" height="36" alt="" />
          <span>
            TOEIC <b>{'900'}</b>
          </span>
        </a>
        <p className="caption">We’ll help you learn better, one lesson at a time.</p>
      </div>
      <nav aria-labelledby="foot-study">
        <h2 id="foot-study">Study</h2>
        <ul>
          {PAGES.map(({ label, href }) => (
            <li key={href}>
              <a href={href} data-lessons>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-labelledby="foot-connect">
        <h2 id="foot-connect">Connect</h2>
        <ul>
          {PROFILES.map(({ label, href, icon }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer me">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={icon} />
                </svg>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
