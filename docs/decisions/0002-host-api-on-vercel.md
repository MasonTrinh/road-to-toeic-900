# 0002 Host the API on Vercel Hobby, not Cloud Run

**Status:** Accepted, December 2026.

**Context.** Cloud Run sits near the Firestore data and runs a normal Node server, but needs a billing
account on the Google Cloud project. The owner does not pay for hosting.

**Options.** Cloud Run (needs billing); Firebase Functions (needs the paid Blaze plan); Vercel Hobby.

**Decision.** A second Vercel project with Root Directory `server`, on the free plan.

**Consequences.**
- The server runs as one function: no long-lived memory, so rate-limit counts and the content cache
  are per instance.
- Bodies are capped at 4.5 MB (progress batches are split; the all-papers exam answer must stay small).
- Vercel's Fastify launcher has quirks: see the [deploy runbook](../how-to/deploy.md#known-failures-and-their-causes).
- Firestore is in `nam5` (US), so each API call crosses to the US.
