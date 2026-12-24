// The page inside the extension demo: self-written news (sampleNews/page.html) with the REAL extension in it.
import { NEWS_WORDS } from './sampleContent';

/**
 * Puts the scripts into the page.
 * @param {{page: string, tourScript: string, contentScript: string, uiCss: string, icon: string}} files - The page, the
 *   stand-in for Chrome with the tour's controls (sampleNews/tour.js), then the extension's script, styles and icon (a
 *   data address).
 * @returns {string} The HTML document.
 */
export function sampleNewsPage({ page, tourScript, contentScript, uiCss, icon }) {
  const answers = Object.fromEntries(
    NEWS_WORDS.map(({ word, pos, meaningVi, ipa, example }) => [word, { word, pos, meaningVi, ipa, example }]),
  );
  const assets = { 'ui.css': `data:text/css,${encodeURIComponent(uiCss)}`, 'icons/icon-32.png': icon };
  const data = `window.sampleAnswers = ${JSON.stringify(answers)}; window.sampleAssets = ${JSON.stringify(assets)};`;
  return page
    .replace('{{TOUR}}', () => asInlineScript(`${data}\n${tourScript}`))
    .replace('{{EXTENSION}}', () => asInlineScript(contentScript));
}

/**
 * Keeps a script from closing its own tag.
 * @param {string} code - The script.
 * @returns {string} The same script, safe inside <script>.
 */
function asInlineScript(code) {
  return code.replaceAll('</script', '<\\/script');
}
