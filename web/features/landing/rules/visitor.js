// Where the home address leads. Someone new gets the landing page at /; someone who has opened the lessons on this
// device is sent from / to /lessons (next.config.mjs reads the cookie). /?tour=1 always shows the landing page.
export const LEARNER_COOKIE = 'toeic900-learner';
export const TOUR_QUERY = 'tour';
export const TOUR_HREF = `/?${TOUR_QUERY}=1`;
export const LESSONS_HREF = '/lessons';

const ONE_YEAR_SECONDS = 31536000;

/**
 * Remembers on this device that the person uses the lessons, so / opens the lesson list from now on.
 * @returns {void}
 */
export function rememberLearner() {
  document.cookie = `${LEARNER_COOKIE}=1;path=/;max-age=${ONE_YEAR_SECONDS};SameSite=Lax`;
}

/**
 * Whether the address asks for the landing page even for someone who already learns here.
 * @returns {boolean} True for /?tour=1.
 */
export function asksForTour() {
  return new URLSearchParams(window.location.search).has(TOUR_QUERY);
}
