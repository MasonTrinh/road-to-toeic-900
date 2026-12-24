// Breadcrumb trail of a screen inside a Day: Lessons › Day N › ...rest.

/**
 * Builds the trail from the lesson list down to a Day and the screens below it.
 * @param {string} slug Day slug.
 * @param {{no: number|string}} day The lesson.
 * @param {{label: string, href?: string, onClick?: Function}[]} rest Items below the Day; the last is the current page.
 * @returns {{label: string, href?: string, onClick?: Function}[]} Breadcrumb items.
 */
export function dayCrumbs(slug, day, ...rest) {
  return [{ label: 'Lessons', href: '/lessons' }, { label: `Lesson ${day.no}`, href: `/day/${slug}` }, ...rest];
}
