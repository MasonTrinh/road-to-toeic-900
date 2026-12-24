import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sampleNewsPage } from '@/features/landing/rules/sampleNewsPage';

// Built once: the extension's files are read at build time, so no server function is needed.
export const dynamic = 'force-static';

const EXTENSION_FOLDER = path.join(process.cwd(), '..', 'extension');
const PAGE_FOLDER = path.join(process.cwd(), 'features', 'landing', 'sampleNews');

/**
 * The page inside the landing page's extension demo.
 * @returns {Promise<Response>} HTML that search engines should skip.
 */
export async function GET() {
  const [page, tourScript, contentScript, uiCss, icon] = await Promise.all([
    readFile(path.join(PAGE_FOLDER, 'page.html'), 'utf8'),
    readFile(path.join(PAGE_FOLDER, 'tour.js'), 'utf8'),
    readFile(path.join(EXTENSION_FOLDER, 'content.js'), 'utf8'),
    readFile(path.join(EXTENSION_FOLDER, 'ui.css'), 'utf8'),
    readFile(path.join(EXTENSION_FOLDER, 'icons', 'icon-32.png'), 'base64'),
  ]);
  const html = sampleNewsPage({ page, tourScript, contentScript, uiCss, icon: `data:image/png;base64,${icon}` });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
}
