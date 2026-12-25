/**
 * Downloads the parts only the Neobrutalism design has, styles and heading font included, so that switching to it shows
 * the finished page at once.
 * @returns {Promise<void>} When they are ready. Rejects without a connection.
 */
export async function loadNeoDesign() {
  await Promise.all([import('@/features/navigation/NeoMenu'), import('@/features/lesson/components/NeoLessonList')]);
  // A heading in the fallback font is no reason to stop the switch.
  await document.fonts.load("16px 'Dela Gothic One'").catch(() => console.warn('The heading font did not load.'));
}
