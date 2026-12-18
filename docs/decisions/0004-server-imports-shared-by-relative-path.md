# 0004 Server imports `packages/shared` by relative path

**Status:** Accepted, December 2026.

**Context.** The workspace links `@road-to-toeic/shared` in `node_modules`. Vercel's function bundle for
`server/` did not include that link, so production failed with `ERR_MODULE_NOT_FOUND`.

**Options.** Publish the package; add a build step that bundles the server; import by relative path.

**Decision.** Only files in `server/src/rules/` import `'../../../packages/shared/…js'`. The web keeps the
package name (Next compiles it through `transpilePackages`).

**Consequences.** `server/test/architecture.test.js` fails on `from '@road-to-toeic/` inside `server/src`.
Other server layers get shared rules through `rules/`.
