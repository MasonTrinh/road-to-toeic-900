# 0012. The app is English only: no language setting, no translation layer

**Status:** Accepted (2026-12-21)

## Context

The app is a personal study tool for TOEIC, an English exam, and the owner wants it simple. It had a Language tab
(English, Tiếng Việt, 中文, 한국어), a `t()` function called 568 times in 72 web files, three catalogues of 1,223
messages, a language cookie and `localStorage` key, a `locale` preference in `PATCH /app/v1/me` and in
`customer/{uid}`, and the `test:i18n` check. Lesson material (theory, vocabulary meanings) was never translated, so
a Korean interface still showed Vietnamese explanations (the screenshot that started this).

## Options

1. Keep the languages and translate the lesson material too: about 540 theory and grammar strings, three more
   languages, a new data shape, and a new bundle per language. Large and permanent upkeep for one learner.
2. Remove the Language tab and make `t()` return its input: small diff, but 72 files keep a hook that does nothing.
3. Remove the feature and every `t()` call, in small commits per area.

## Decision

Option 3. UI text is English, written directly in the components. `features/language`, the Settings Language tab,
the cookie and storage key, `locale` in the API, rules and `CustomerProvider`, and `test:i18n` are deleted.
`englishLabels.js` stays: it turns old Vietnamese lesson titles into English display labels.

## Consequences

- `PATCH /app/v1/me` answers 400 to a body with `locale`. A tab still open on the old web build, saving a language,
  fails until it reloads (the failure is only logged).
- Existing `customer/{uid}` documents may keep a stale `locale` field; nothing reads or removes it. `firestore.rules`
  no longer lists it as an allowed key, which matters only for direct browser writes (the web does none, decision 0005).
- `firestore.rules` was edited in the repo and is NOT deployed; deploying rules is a separate step for the owner.
- New UI text needs no catalogue entry. Adding a language later means re-introducing a translation layer.
- Theory and grammar text still has Vietnamese explanations. Rewriting it in English is a separate, content-only task.
