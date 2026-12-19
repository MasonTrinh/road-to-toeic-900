'use client';

// Kit entries: Foundations: colours, spacing and type, which are not components.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Section } from '@/shared/ui/atoms/Section';
import { Switch } from '@/shared/ui/atoms/Switch';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { COLORS, SPACES, entry, example } from './helpers';

function SettingRowDemo() {
  const [on, setOn] = useState(true);
  return (
    <div className="setting-row">
      <div>
        <strong>Auto replay</strong>
        <small>Play the audio again.</small>
      </div>
      <Switch checked={on} onChange={() => setOn(!on)} />
    </div>
  );
}

export const FOUNDATIONS_ENTRIES = [
  entry(
    'colors',
    'Colors',
    'Foundations',
    null,
    'Use var(--…) from styles/tokens.css, never a hex value. Switch the palette above to check every theme.',
    [
      example(
        'Tokens',
        () => (
          <div className="kit-swatches">
            {COLORS.map((name) => (
              <div key={name}>
                <span style={{ background: `var(--${name})` }} />
                <code>--{name}</code>
              </div>
            ))}
          </div>
        ),
        '.thing { color: var(--text); background: var(--surface); border: 1px solid var(--border); }',
      ),
    ],
  ),
  entry('spacing', 'Spacing', 'Foundations', null, 'Gaps and padding come from the spacing scale.', [
    example(
      'Scale',
      () => (
        <div className="kit-spaces">
          {SPACES.map((n) => (
            <div key={n}>
              <span style={{ width: `var(--space-${n})` }} />
              <code>--space-{n}</code>
            </div>
          ))}
        </div>
      ),
      '.thing { display: flex; gap: var(--space-3); padding: var(--space-4); }',
    ),
  ]),
  entry(
    'list-screen',
    'List screen',
    'Layouts',
    null,
    'A screen people browse: header, section title, grid of NavCard. The page scrolls normally.',
    [
      example(
        'PageHeader + Section + grid',
        () => (
          <Section title="Lesson activities" lead="Work from top to bottom.">
            <div className="kit-index">
              <NavCard href="/kit/list-screen" lead="1" title="Theory" meta="1 section" />
              <NavCard href="/kit/list-screen" lead="2" title="Flashcards" meta="25 words" />
            </div>
          </Section>
        ),
        '<PageHeader eyebrow="Lesson 1" title="DAY 1" subtitle="…" />\n<Section title="Lesson activities" lead="…">\n  <div className="lesson-activity-grid">\n    <NavCard … />\n  </div>\n</Section>',
      ),
    ],
  ),
  entry(
    'empty-state',
    'Empty state',
    'Patterns',
    null,
    'Nothing yet: say what to do next. Every async screen needs skeleton, empty and error with retry.',
    [
      example(
        '.empty-state (styles/words.css)',
        () => (
          <div className="empty-state">
            <h3>No saved words yet</h3>
            <p>Select a word to look it up.</p>
          </div>
        ),
        '<div className="empty-state">\n  <h3>No saved words yet</h3>\n  <p>Select a word to look it up.</p>\n</div>',
      ),
    ],
  ),
  entry('undo-bar', 'Undo bar', 'Patterns', null, 'After a delete. Prefer undo over a confirm dialog.', [
    example(
      '.undo-bar (styles/words.css)',
      () => (
        <div className="undo-bar">
          <span>Removed “reluctant”.</span>
          <Button size="sm">Undo</Button>
        </div>
      ),
      '<div className="undo-bar">\n  <span>Removed “reluctant”.</span>\n  <Button size="sm" onClick={restore}>Undo</Button>\n</div>',
    ),
  ]),
  entry('setting-row', 'Setting row', 'Patterns', null, 'One setting: name left, control right.', [
    example(
      '.setting-row (styles/appearance.css)',
      SettingRowDemo,
      '<div className="setting-row">\n  <div><strong>Auto replay</strong><small>Play the audio again.</small></div>\n  <Switch checked={on} onChange={toggle} />\n</div>',
    ),
  ]),
];
