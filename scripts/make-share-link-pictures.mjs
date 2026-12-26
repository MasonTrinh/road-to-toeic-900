// Makes the three pictures of a pasted room link (web/public/brand/share-links) from the story art and colours. Run it
// again after changing them: node scripts/make-share-link-pictures.mjs. Needs Google Chrome and macOS `sips`;
// CHROME_PATH points to another Chrome.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB = new URL('../web/', import.meta.url);
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const NAME = 'TooPeak'; // not the address: the picture always comes with the link
/** Picture name → story colour, face and the chicken's mild dare. */
const PICTURES = {
  mistake: { colour: 'bad', face: 'mocking', line: 'Câu này khoai đấy. Vào làm thử xem?' },
  set: { colour: 'set', face: 'smirk', line: 'Làm xong một bộ rồi. Đến lượt bạn đấy.' },
  right: { colour: 'good', face: 'slow-clap', line: 'Đúng sạch luôn. Đến bạn thử đấy.' },
};

run();

/**
 * Draws every picture and saves it as a JPG.
 * @returns {void}
 */
function run() {
  const folder = mkdtempSync(join(tmpdir(), 'share-links-'));
  const tokens = readFileSync(new URL('styles/tokens.css', WEB), 'utf8');
  for (const [name, picture] of Object.entries(PICTURES)) {
    const page = join(folder, `${name}.html`);
    const screenshot = join(folder, `${name}.png`);
    writeFileSync(page, pageOf(picture, tokens));
    execFileSync(CHROME, [
      '--headless=new',
      '--allow-file-access-from-files',
      '--hide-scrollbars',
      '--window-size=1200,630',
      '--virtual-time-budget=3000',
      `--screenshot=${screenshot}`,
      pathToFileURL(page).href,
    ]);
    const target = new URL(`public/brand/share-links/${name}.jpg`, WEB).pathname;
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', 'high', screenshot, '--out', target]);
  }
  rmSync(folder, { recursive: true, force: true });
}

/**
 * The page one picture is a screenshot of. Everything that matters is inside the middle 630 x 630, because Zalo and
 * Messenger may crop to a square.
 * @param {{colour: string, face: string, line: string}} picture - see PICTURES
 * @param {string} tokens - the text of tokens.css
 * @returns {string} HTML
 */
function pageOf({ colour, face, line }, tokens) {
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Bold; src: url('${fileOf('public/fonts/BeVietnamPro-Bold.ttf')}'); }
@font-face { font-family: SemiBold; src: url('${fileOf('public/fonts/BeVietnamPro-SemiBold.ttf')}'); }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: ${colourOf(tokens, colour)}; }
main { position: absolute; left: 310px; top: 0; width: 580px; height: 630px; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; }
p { position: relative; margin: 0; padding: 26px 34px; border-radius: 34px; background: ${colourOf(tokens, 'paper')};
  color: ${colourOf(tokens, 'ink')}; font: 46px Bold, sans-serif; text-wrap: balance;
  box-shadow: 0 14px 34px ${colourOf(tokens, 'shadow')}; }
p::after { content: ''; position: absolute; left: 0; right: 0; bottom: -22px; width: 0; margin: auto;
  border: 22px solid transparent; border-top-color: ${colourOf(tokens, 'paper')}; border-bottom: 0; }
img { height: 350px; margin: 14px 0 0; object-fit: contain; }
span { padding: 8px 22px; border-radius: 99px; background: ${colourOf(tokens, 'pill')};
  color: ${colourOf(tokens, 'pill-ink')}; font: 24px SemiBold, sans-serif; white-space: nowrap; }
</style><main><p lang="vi">${line}</p><img src="${fileOf(`public/brand/chick-stories/${face}.webp`)}" alt="">
<span>${NAME}</span></main>`;
}

/**
 * One story colour of tokens.css.
 * @param {string} tokens - the text of the file
 * @param {string} name - "bad" for --story-bad
 * @returns {string} the CSS colour
 */
function colourOf(tokens, name) {
  return tokens.match(new RegExp(`--story-${name}: ([^;]+);`))[1];
}

/**
 * The address of a file of web/, for the local page.
 * @param {string} path - "public/fonts/…"
 * @returns {string} a file: address
 */
function fileOf(path) {
  return new URL(path, WEB).href;
}
