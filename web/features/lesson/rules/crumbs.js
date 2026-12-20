// Breadcrumb trail of a screen inside a Day: Lessons › Day N › ...rest.

/**
 * Builds the trail from the lesson list down to a Day and the screens below it.
 * @param {(key: string, args?: any[]) => string} t Translate function.
 * @param {string} slug Day slug.
 * @param {{no: number|string}} day The lesson.
 * @param {{label: string, href?: string, onClick?: Function}[]} rest Items below the Day; the last is the current page.
 * @returns {{label: string, href?: string, onClick?: Function}[]} Breadcrumb items.
 */
export function dayCrumbs(t, slug, day, ...rest) {
  return [{ label: t('Lessons'), href: '/' }, { label: t('Lesson {0}', [day.no]), href: `/day/${slug}` }, ...rest];
}
