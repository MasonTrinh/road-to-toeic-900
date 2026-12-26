# Shared modules

| Directory | Responsibilities | Examples |
| --- | --- | --- |
| `ui/atoms/` | Reusable controls and visual elements | Button, Badge, Input, Icon |
| `ui/molecules/` | Controls composed for a specific task | NavCard, Speak, AudioPlayer |
| `ui/organisms/` | Overlays and event scenes | Modal, Drawer, MidAutumnScene |
| `ui/templates/` | Screen layouts without domain content | ScreenLayout, SplitPane |
| `ui/hooks/` | UI behavior | usePageSize, useSlideIn, useSlidingHighlight, useSheetDrag |
| `lib/storage/` | Safe localStorage access and the list of every key the app writes | loadJson, STORAGE_KEYS |
| `lib/text/` | Words and text: matching what the learner types, English labels, error copy | matchesAny, englishLabel, errorCopy |
| `lib/` (root) | Small helpers that need no group | media, shuffle, slogan |

Keep learner state, account actions and lesson loading in [features](../features/README.md).
Data comes from `web/adapters/`; `shared/ui` never calls it (the architecture test checks).

See the [UI kit](../../docs/ui-kit.md) for which component to use.
Import UI components by file. The TOEIC constants (what each Part is) live in [`packages/shared/toeic/`](../../packages/shared/toeic/index.js): the API server needs them too.
