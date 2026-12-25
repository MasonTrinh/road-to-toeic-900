// The main places of the app, for the menus that show them as one row or column of links.

export const MAIN_LINKS = [
  { href: '/lessons', icon: 'home', label: 'Lessons', exact: true },
  { href: '/practice', icon: 'pen', label: 'Practice by Part', shortLabel: 'Practice', exact: false },
  { href: '/exam', icon: 'exam', label: 'Exam room', exact: false },
  { href: '/vocabulary', icon: 'book', label: 'Vocabulary', exact: false },
];

/**
 * Whether a main link is the page the learner is on.
 * @param {{href: string, exact: boolean}} link - One of MAIN_LINKS.
 * @param {string} currentPath - "/practice/5"
 * @returns {boolean} True for the page itself, and for the pages below it unless `exact`.
 */
export function isCurrentLink(link, currentPath) {
  return link.exact ? currentPath === link.href : currentPath.startsWith(link.href);
}
