import path from 'node:path';
import nextEnv from '@next/env';
import { CLASSIC, DESIGN_COOKIE, NEO, POP, WHITEBOARD } from './features/appearance/designs.js';
import { MEDIA_BASE } from './shared/lib/media.js';

// One .env.local for the whole repo (web, API server, scripts), kept at the repo root.
// Next has already loaded web/ (no env files there), so force a reload from the root.
nextEnv.loadEnvConfig(path.resolve(import.meta.dirname, '..'), process.env.NODE_ENV !== 'production', console, true);

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // @road-to-toeic/shared is plain ESM outside web/; let Next compile it like app code.
  transpilePackages: ['@road-to-toeic/shared'],
  // Put the page's title and og: tags in <head> for every visitor. Next streams them into the body for crawlers it
  // does not know, and Zalo is one of them: its link preview would be empty.
  htmlLimitedBots: /.*/,
  // Keep verification builds separate from a running local preview.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  /**
   * The landing page is static, so the address picks the page of the chosen design before anything is drawn:
   * app/(landing-neo), app/(landing-pop), or app/(landing) for the classic one. Everybody else, search engines included, gets
   * the default: app/(landing-whiteboard).
   * @returns {Promise<{beforeFiles: object[]}>} One rule per design.
   */
  async rewrites() {
    return {
      beforeFiles: [
        ...[NEO, POP].map((id) => ({
          source: '/',
          has: [{ type: 'cookie', key: DESIGN_COOKIE, value: id }],
          destination: `/home-${id}`,
        })),
        {
          source: '/',
          missing: [{ type: 'cookie', key: DESIGN_COOKIE, value: CLASSIC }],
          destination: `/home-${WHITEBOARD}`,
        },
      ],
    };
  },
  // Content stores CDN URLs. Any "/assets/..." ref still left (Firestore docs not re-pushed,
  // freshly imported media before `npm run push-assets`) is sent to the CDN on Vercel;
  // locally it is served from public/assets.
  async redirects() {
    if (!process.env.VERCEL) return [];
    return [{ source: '/assets/:path*', destination: `${MEDIA_BASE}:path*`, permanent: false }];
  },
};
