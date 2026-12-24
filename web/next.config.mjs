import path from 'node:path';
import nextEnv from '@next/env';
import { LEARNER_COOKIE, LESSONS_HREF, TOUR_QUERY } from './features/landing/rules/visitor.js';
import { MEDIA_BASE } from './shared/lib/media.js';

// One .env.local for the whole repo (web, API server, scripts), kept at the repo root.
// Next has already loaded web/ (no env files there), so force a reload from the root.
nextEnv.loadEnvConfig(path.resolve(import.meta.dirname, '..'), process.env.NODE_ENV !== 'production', console, true);

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // @road-to-toeic/shared is plain ESM outside web/; let Next compile it like app code.
  transpilePackages: ['@road-to-toeic/shared'],
  // Keep verification builds separate from a running local preview.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  // / is the landing page; someone who already learns here goes on to the lessons (features/landing/rules/visitor.js).
  // Content stores CDN URLs. Any "/assets/..." ref still left (Firestore docs not re-pushed,
  // freshly imported media before `npm run push-assets`) is sent to the CDN on Vercel;
  // locally it is served from public/assets.
  async redirects() {
    const learnerToLessons = {
      source: '/',
      has: [{ type: 'cookie', key: LEARNER_COOKIE }],
      missing: [{ type: 'query', key: TOUR_QUERY }],
      destination: LESSONS_HREF,
      permanent: false,
    };
    if (!process.env.VERCEL) return [learnerToLessons];
    return [learnerToLessons, { source: '/assets/:path*', destination: `${MEDIA_BASE}:path*`, permanent: false }];
  },
};
