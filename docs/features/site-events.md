# Site events and the Dev zone

Seasonal themes for the whole site, picked by the owner at `/dev` without a deploy.
An event changes colours, scenery, the drawer mascot and the phone address bar. It never changes lessons or progress.

## What the learner sees

- Every page under [the site layout](../../web/app/%28site%29/layout.js) shows the running event. Learners cannot switch it.
- Events: `christmas`, `tet` (Lunar New Year), `women-day` (Vietnam, 20/10), `ha-giang` (highlands, not a holiday), `mid-autumn`, or none.
- The learner's own light/dark mode and colour palette still apply. See [appearance](appearance.md).
- Only the classic design shows events, by the owner's decision ([0021](../decisions/0021-whiteboard-is-the-default-design.md)). It is not the default, so a learner sees them only after picking it. `/preview/<event>` is always classic.

Owner and tool routes:

| Route | What it is |
|---|---|
| [`/dev`](../../web/app/%28dev%29/dev/page.js) | Password form, then a theme picker with a live preview and a Save button. Has its own shell, `noindex` |
| [`/preview/<event>`](../../web/app/%28preview%29/preview/%5Bevent%5D/layout.js) | The lesson list with the event forced by the URL (`/preview/tet`, `/preview/none`). No password, `noindex` |

## How it works

Example: the owner switches from Christmas to Tết.

1. `/dev` runs on every request (`force-dynamic`). [`isDevAuthorized`](../../web/features/dev/session.js) checks the cookie. Without it, [DevLogin](../../web/features/dev/DevLogin.js) shows.
2. DevLogin posts to [`/api/dev/login`](../../web/app/api/dev/login/route.js). A right password sets the `toeic900-dev` cookie, signed by [token.js](../../web/features/dev/token.js). The page refreshes.
3. [DevPanel](../../web/features/dev/DevPanel.js) gets the current event from [`getActiveEvent`](../../web/adapters/resources/theme.js). Picking Tết loads `/preview/tet` in a 1280×800 frame, scaled to fit. Nothing is saved yet.
4. Save posts `{ event: 'tet' }` to [`/api/dev/theme`](../../web/app/api/dev/theme/route.js). It checks the session and the id, then calls `setActiveEvent`.
5. `setActiveEvent` sends `PUT /app/v1/theme` to the API: [route](../../server/src/routes/app/themeRoutes.js) → [schema](../../server/src/schemas/themeSchema.js) → [controller](../../server/src/controllers/themeController.js) → [service](../../server/src/services/theme/setActiveSiteEvent.js) → [repository](../../server/src/repositories/themeRepository.js).
6. The repository writes `meta/theme` `{ event, updatedAt }` to Firestore, then replaces the `theme` entry in Redis.
7. Back in the web app, `revalidateTag('theme')` clears Next's cached read.
8. On the next visit the site layout calls `getActiveEvent` → `GET /app/v1/theme` → [service](../../server/src/services/theme/getActiveSiteEvent.js) → Redis, or Firestore on a miss.
9. [SiteDocument](../../web/features/navigation/SiteDocument.js) renders `<html data-event="tet">` and passes the id to [EventProvider](../../web/features/event/EventProvider.js).
10. CSS in [`styles/events/`](../../web/styles/events/tet.css) matches `data-event`. [AppShell](../../web/features/navigation/AppShell.js) draws the scene, [NavDrawer](../../web/features/navigation/NavDrawer.js) the mascot, and `generateViewport` sets the address bar colour.

Nothing about the event is kept in localStorage or a learner cookie. The browser never calls the theme API.

## Rules

Event values:

- The allowed ids are `EVENT_IDS` in [packages/shared/theme.js](../../packages/shared/theme.js). `null` means none. Web and server both use it.
- `DEFAULT_EVENT` is `christmas`. It is used when nobody has chosen, the stored id is unknown, the API fails or is slow, or `NEXT_PUBLIC_API_URL` is empty.
- A chosen "None" (`event: null`) is kept. It is not replaced by the default.
- The PUT body must be exactly `{ event }` with a known id. Anything else is 400 and nothing is written.

Caching:

| Layer | Lifetime | Cleared by a change |
|---|---|---|
| Next fetch cache, tag `theme` | `REVALIDATE_SECONDS` = 300 | Yes, but only for a change made through `/dev` |
| Redis key `theme` | `THEME_CACHE_TTL_SECONDS` = 604800 (7 days) | Yes, replaced on write |
| HTTP `ETag` + `max-age` on the GET | `CONTENT_MAX_AGE_SECONDS` = 60 | No |

- A missing `meta/theme` is not cached, so the first choice shows at once.
- Redis failures never fail a request. Each call has a 2000 ms limit ([redis.js](../../server/src/integrations/redis.js)). Without Redis, every API read goes to Firestore.
- The web waits 2500 ms for a read and 8000 ms for a write.

Dev zone session:

- With no `DEV_ZONE_PASSWORD` the zone is closed: the page says "Disabled", login answers 503. There is no default password.
- Passwords and signatures are compared in constant time. A wrong password waits 600 ms and gets 401.
- The cookie is `<expiry>.<HMAC-SHA256>`, `httpOnly`, `sameSite=strict`, `secure` in production, valid for `SESSION_SECONDS` (30 days).
- The password is the signing key. Changing it ends every session.
- If the session expires while the panel is open, Save gets 401 and the password form returns.

Rendering and CSS:

- The server renders with the event and the client gets the same value, so there is no hydration mismatch or colour flash.
- [globals.css](../../web/app/globals.css) loads every event file, after `tokens.css`. Inactive ones match nothing.
- Event selectors start with `:root[data-event='<id>']`. Each file has colour blocks for light, system dark and forced dark. The file headers explain the specificity tie with `data-theme`.
- Events set no brand colour. The learner's palette stays the primary colour ([appearance.css](../../web/styles/appearance.css)).
- Each event file has a `prefers-reduced-motion` block.
- The mascot is `<id>-mark.webp` in `web/public/brand/events/`, or `chicken-mark.webp` with no event
  ([mascotMark.js](../../web/features/event/mascotMark.js)). Import it there; by its `/brand/…` address it is asked for again at every visit.
- The preview shares `SiteDocument` with the real site and never reads or writes `meta/theme`.

## Trade-offs

| Choice | Why | Cost | Alternative |
|---|---|---|---|
| One site-wide event set by the owner | An operator's decision, not a learner switch ([events.js](../../web/features/event/events.js)) | Learners cannot turn scenery off | A learner setting |
| Theme goes through the API | The web no longer touches Firestore or holds a service account ([0009](../decisions/0009-theme-served-by-the-api.md)) | A network call on a cold render | Web reads and writes Firestore (old [0007](../decisions/0007-dev-zone-stays-in-the-web-app.md)) |
| `PUT /app/v1/theme` has no auth | Owner chose simplicity for now; damage is cosmetic and reversible ([0009](../decisions/0009-theme-served-by-the-api.md)) | Anyone who knows the API address can change the theme | Secret header, or the owner's Google account as admin |
| Login and picker stay in the web app | Owner-only screen with no outside client ([0009](../decisions/0009-theme-served-by-the-api.md)) | The password protects the screen, not the API | Dev sessions in the API |
| Read on the server, during render | First paint has the right colours ([0009](../decisions/0009-theme-served-by-the-api.md)) | Layout waits up to 2.5 s on a slow API | Fetch on the client |
| Fall back to a default on errors | A broken theme must not take the app down ([theme.js](../../web/adapters/resources/theme.js)) | An outage can show Christmas in any season | Fall back to no event |
| Cookie signed with the password | Anyone can set a localStorage flag; only the server can sign ([token.js](../../web/features/dev/token.js)) | One session cannot be revoked alone | Stored sessions |
| Ids shared, labels and colours in the web | The server must validate ids ([theme.js](../../packages/shared/theme.js)) | A new event touches several files | All of it in shared |

## Limits and known gaps

- The write route is open (TODO in [themeRoutes.js](../../server/src/routes/app/themeRoutes.js)). CORS does not stop a direct call.
- A direct API or Firestore change does not clear the web cache. It can take 300 s after an API call, and also up to Redis's 7 days after a console edit: change the event in the Dev zone, or delete the key in Upstash.
- Looks like: a failed Redis write leaves the old theme for up to 7 days, or until the event is saved again. `set` in [redis.js](../../server/src/integrations/redis.js) only logs errors, so the PUT still answers 200.
- Looks like: `/dev` can mark the wrong event "live" when the API read fails. It shows `DEFAULT_EVENT` as current, and Save is disabled for that option.
- Password guessing is only slowed per request (600 ms). There is no attempt count or lockout, and parallel requests are not limited.
- There is no sign-out button or route for the Dev zone.
- The preview covers the lesson list only. A link clicked inside the frame goes to a real route, which shows the saved event.
- Events do not start or end by date. The owner switches them by hand.
- Tests cover the token, the event list and the API theme routes. The web adapter, the Dev routes and the scenes have no test.

## Where to change what

| To change X | Files | Check to run |
|---|---|---|
| Add or remove an event | [ids](../../packages/shared/theme.js); [labels, address bar colour](../../web/features/event/events.js); a file in `web/styles/events/` and its import in [globals.css](../../web/app/globals.css); a scene in `web/shared/ui/organisms/` and [AppShell](../../web/features/navigation/AppShell.js); `web/public/brand/events/<id>-mark.webp` and its import in [mascotMark.js](../../web/features/event/mascotMark.js); [API contract](../../server/openapi.app.yaml); the [kit](../ui-kit.md) | `npm run test:dev-zone` (it lists the ids), `npm run test:server`, `npm run test:ui-kit`, `npm run build` |
| Default event | [packages/shared/theme.js](../../packages/shared/theme.js) | `npm run test:dev-zone`, `npm run test:server` |
| Web cache time or fallback | [theme.js](../../web/adapters/resources/theme.js) | `npm run build`, then save a theme in `/dev` and reload |
| Shared cache or protecting the write | [themeRules.js](../../server/src/rules/themeRules.js), [repository](../../server/src/repositories/themeRepository.js), [route](../../server/src/routes/app/themeRoutes.js), [web adapter](../../web/adapters/resources/theme.js) | `npm run test:server` |
| Password or session | [token.js](../../web/features/dev/token.js), [session.js](../../web/features/dev/session.js), [login route](../../web/app/api/dev/login/route.js) | `npm run test:dev-zone` |
| Picker or preview | [DevPanel](../../web/features/dev/DevPanel.js), [preview](../../web/app/%28preview%29/preview/%5Bevent%5D/page.js), [dev.css](../../web/styles/dev.css) | `npm run build`, open `/dev` |
