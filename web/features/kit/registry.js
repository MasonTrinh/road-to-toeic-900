'use client';

// The kit catalogue (/kit): the app's REAL components. When adding a component to shared/ui, add
// an entry here and a line in docs/ui-kit.md (scripts/test-ui-kit.mjs will remind you).
// Text on the kit pages is deliberately not translated.

import { useState } from 'react';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { ButtonGroup } from '@/shared/ui/atoms/ButtonGroup';
import { Callout } from '@/shared/ui/atoms/Callout';
import { Card } from '@/shared/ui/atoms/Card';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { Input } from '@/shared/ui/atoms/Input';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Section } from '@/shared/ui/atoms/Section';
import { Select } from '@/shared/ui/atoms/Select';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { StarToggle } from '@/shared/ui/atoms/StarToggle';
import { Switch } from '@/shared/ui/atoms/Switch';
import { Textarea } from '@/shared/ui/atoms/Textarea';
import { AudioPlayer } from '@/shared/ui/molecules/AudioPlayer';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { NavCardSkeleton } from '@/shared/ui/molecules/NavCardSkeleton';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { Speak } from '@/shared/ui/molecules/Speak';
import { StepList } from '@/shared/ui/molecules/StepList';
import { Drawer } from '@/shared/ui/organisms/Drawer';
import { Modal } from '@/shared/ui/organisms/Modal';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { ScreenLayout } from '@/shared/ui/templates/ScreenLayout';
import { SplitPane } from '@/shared/ui/templates/SplitPane';

export const GROUPS = [
  'Foundations',
  'Layouts',
  'Actions',
  'Forms',
  'Display',
  'Loading',
  'Navigation',
  'Media',
  'Overlays',
  'Patterns',
];

const COLORS = [
  'brand',
  'brand-surface',
  'surface',
  'surface-sunken',
  'text',
  'text-muted',
  'border',
  'success',
  'warning',
  'danger',
];
const SPACES = [1, 2, 3, 4, 5, 6];
const CLASSNAME = ['className', 'string', "''", 'Extra class on the root element.'];
const CHILDREN = ['children', 'node', '', 'Content.'];

const entry = (slug, name, group, layer, use, examples, props) => ({
  slug,
  name,
  group,
  use,
  examples,
  props,
  from: layer && `import { ${name} } from '@/shared/ui/${layer}/${name}';`,
});
const example = (title, Demo, code) => ({ title, Demo, code });

function SelectDemo() {
  const [value, setValue] = useState('3');
  return (
    <Select value={value} onChange={(e) => setValue(e.target.value)} aria-label="Delay">
      <option value="2">2 seconds</option>
      <option value="3">3 seconds</option>
      <option value="5">5 seconds</option>
    </Select>
  );
}

const ERROR_KINDS = ['404', 'offline', 'server', 'signedout', 'slow', 'crash'];

function ErrorScreenDemo() {
  const [kind, setKind] = useState('404');
  return (
    <div style={{ width: '100%' }}>
      <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
        {ERROR_KINDS.map((id) => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </Select>
      <ErrorScreen
        compact
        kind={kind}
        onRetry={() => {}}
        onSignIn={() => {}}
        details={
          kind === 'server' || kind === 'crash' ? 'status: 503\nwhere:  GET /app/v1/days\nid:     a41f-9c20' : undefined
        }
      />
    </div>
  );
}

function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Switch checked={on} onChange={() => setOn(!on)}>
      Auto replay
    </Switch>
  );
}

function StarDemo() {
  const [on, setOn] = useState(false);
  return <StarToggle on={on} label="Star" onClick={() => setOn(!on)} />;
}

function StepDemo() {
  const [step, setStep] = useState(1);
  return (
    <StepList
      items={[{ id: 'a' }, { id: 'b' }, { id: 'c' }]}
      currentIndex={step}
      onPick={setStep}
      isDone={(s) => s.id === 'a'}
      isWrong={(s) => s.id === 'c'}
    />
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(0);
  return <Pagination page={page} total={20} pageSize={6} onChange={setPage} />;
}

function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Transcript">
        <p>Where is the meeting room?</p>
      </Modal>
    </>
  );
}

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onClose={() => setOpen(false)} label="Menu">
        <Button onClick={() => setOpen(false)}>Close</Button>
      </Drawer>
    </>
  );
}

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

const lines = (label, count) =>
  Array.from({ length: count }, (_, i) => (
    <Card key={i} quiet>
      {label} {i + 1}
    </Card>
  ));

function ScreenDemo() {
  return (
    <div className="kit-frame">
      <ScreenLayout
        header={<PageHeader eyebrow="Day 1" title="Practice" />}
        footer={
          <>
            <Button>Previous</Button>
            <Button variant="primary">Next</Button>
          </>
        }
      >
        {lines('Row', 8)}
      </ScreenLayout>
    </div>
  );
}

function SplitDemo() {
  return (
    <div className="kit-frame">
      <ScreenLayout>
        <SplitPane ratio="half" aside={<Card>{lines('Passage', 6)}</Card>}>
          {lines('Question', 6)}
        </SplitPane>
      </ScreenLayout>
    </div>
  );
}

export const ENTRIES = [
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
    'icon',
    'Icon',
    'Foundations',
    'atoms',
    'Line icons. Add a path to this file instead of pasting an SVG.',
    [
      example(
        'All icons',
        () =>
          [
            'settings',
            'menu',
            'close',
            'book',
            'cards',
            'headphones',
            'game',
            'image',
            'pen',
            'list',
            'home',
            'exam',
            'chevron',
            'down',
            'speaker',
            'globe',
          ].map((name) => <Icon key={name} name={name} />),
        '<Icon name="headphones" />',
      ),
    ],
    [
      ['name', 'string', "'book'", 'Which path to draw.'],
      ['size', 'number', '20', 'Width and height in px.'],
    ],
  ),

  entry(
    'screen-layout',
    'ScreenLayout',
    'Layouts',
    'templates',
    'Working screen: header, toolbar and footer stay put, only the body scrolls (windows 1081px wide and up; narrower ones scroll the page).',
    [
      example(
        'Fixed header and footer',
        ScreenDemo,
        '<ScreenLayout header={<PageHeader … />} toolbar={<StepList … />}\n  footer={<><Button>Previous</Button><Button variant="primary">Next</Button></>}>\n  …\n</ScreenLayout>',
      ),
    ],
    [
      ['header', 'node', '', 'Usually PageHeader.'],
      ['toolbar', 'node', '', 'Row under the header, e.g. StepList.'],
      ['footer', 'node', '', 'Sticky action bar.'],
      ['rootRef', 'ref', '', 'Ref of the root element.'],
      CLASSNAME,
      ['children', 'node', '', 'Scrolling body.'],
    ],
  ),
  entry(
    'split-pane',
    'SplitPane',
    'Layouts',
    'templates',
    'Material on the left, work on the right, each column scrolls on its own inside ScreenLayout. Stacks under 1081px.',
    [
      example(
        'Two columns',
        SplitDemo,
        '<ScreenLayout>\n  <SplitPane ratio="half" aside={<Card>…</Card>}>\n    …\n  </SplitPane>\n</ScreenLayout>',
      ),
    ],
    [
      ['aside', 'node', '', 'Left column. Empty means one column.'],
      ['ratio', "'narrow' | 'half' | 'wide'", "'narrow'", 'Left share: 39, 48 or 52%.'],
      ['contentKey', 'string', '', 'Change it to scroll the right column back to the top.'],
      ['asideClassName', 'string', '', 'Extra class, left column.'],
      ['mainClassName', 'string', '', 'Extra class, right column.'],
      CLASSNAME,
      CHILDREN,
    ],
  ),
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
    'button',
    'Button',
    'Actions',
    'atoms',
    'Every text button and button-like link. One primary per screen.',
    [
      example(
        'Variants',
        () => (
          <>
            <Button variant="primary">Primary</Button>
            <Button>Default</Button>
            <Button variant="quiet">Quiet</Button>
          </>
        ),
        '<Button variant="primary">Primary</Button>\n<Button>Default</Button>\n<Button variant="quiet">Quiet</Button>',
      ),
      example(
        'Size and state',
        () => (
          <>
            <Button size="sm">Small</Button>
            <Button disabled>Disabled</Button>
          </>
        ),
        '<Button size="sm">Small</Button>\n<Button disabled>Disabled</Button>',
      ),
      example(
        'As a link',
        () => <Button href="/kit">Back to overview</Button>,
        '<Button href="/kit">Back to overview</Button>',
      ),
    ],
    [
      ['variant', "'default' | 'primary' | 'quiet'", "'default'", 'Visual weight.'],
      ['size', "'sm'", '', 'Smaller button.'],
      ['href', 'string', '', 'Renders a Next link.'],
      ['as', 'element type', "'button'", 'Another tag.'],
      CLASSNAME,
      ['children', 'node', '', 'Label. Strings are translated.'],
    ],
  ),
  entry(
    'button-group',
    'ButtonGroup',
    'Actions',
    'atoms',
    'A row of related actions.',
    [
      example(
        'Aligned to the end',
        () => (
          <ButtonGroup align="end">
            <Button variant="quiet">Cancel</Button>
            <Button variant="primary">Save</Button>
          </ButtonGroup>
        ),
        '<ButtonGroup align="end">\n  <Button variant="quiet">Cancel</Button>\n  <Button variant="primary">Save</Button>\n</ButtonGroup>',
      ),
    ],
    [['align', "'end'", '', 'Push the buttons right.'], CLASSNAME, CHILDREN],
  ),
  entry(
    'icon-button',
    'IconButton',
    'Actions',
    'atoms',
    'Icon-only action. Always give an aria-label.',
    [
      example(
        'Default',
        () => (
          <>
            <IconButton aria-label="Close">
              <Icon name="close" />
            </IconButton>
            <IconButton aria-label="Settings">
              <Icon name="settings" />
            </IconButton>
          </>
        ),
        '<IconButton aria-label="Close">\n  <Icon name="close" />\n</IconButton>',
      ),
    ],
    [['aria-label', 'string', '', 'Required: the accessible name.'], CLASSNAME, CHILDREN],
  ),
  entry(
    'star-toggle',
    'StarToggle',
    'Actions',
    'atoms',
    'Star a word.',
    [example('Toggle', StarDemo, '<StarToggle on={starred} label="Star" onClick={toggle} />')],
    [['on', 'boolean', '', 'Starred state.'], ['label', 'string', '', 'Accessible name and tooltip.'], CLASSNAME],
  ),

  entry(
    'input',
    'Input',
    'Forms',
    'atoms',
    'Single-line text.',
    [
      example(
        'Default',
        () => <Input placeholder="Search words…" aria-label="Search" />,
        '<Input placeholder="Search words…" aria-label="Search" />',
      ),
    ],
    [CLASSNAME, ['…', 'input attributes', '', 'Passed to <input>.']],
  ),
  entry(
    'textarea',
    'Textarea',
    'Forms',
    'atoms',
    'Multi-line text.',
    [
      example(
        'Default',
        () => <Textarea placeholder="Notes" aria-label="Notes" rows={3} />,
        '<Textarea placeholder="Notes" aria-label="Notes" rows={3} />',
      ),
    ],
    [CLASSNAME, ['…', 'textarea attributes', '', 'Passed to <textarea>.']],
  ),
  entry(
    'select',
    'Select',
    'Forms',
    'atoms',
    'Pick one. Never a native select or a long radio list.',
    [
      example(
        'Default',
        SelectDemo,
        '<Select value={delay} onChange={(e) => setDelay(e.target.value)} aria-label="Delay">\n  <option value="2">2 seconds</option>\n  <option value="3">3 seconds</option>\n</Select>',
      ),
    ],
    [
      ['value', 'string', '', 'Selected value.'],
      ['onChange', '(event) => void', '', 'Read event.target.value.'],
      ['disabled', 'boolean', '', 'Not clickable.'],
      ['name', 'string', '', 'Echoed in the event.'],
      CLASSNAME,
      ['children', '<option> list', '', 'The choices.'],
    ],
  ),
  entry(
    'switch',
    'Switch',
    'Forms',
    'atoms',
    'On / off.',
    [example('With a label', SwitchDemo, '<Switch checked={on} onChange={() => setOn(!on)}>Auto replay</Switch>')],
    [['checked', 'boolean', '', 'State.'], ['onChange', '(event) => void', '', 'Flip the state.'], CHILDREN],
  ),

  entry(
    'badge',
    'Badge',
    'Display',
    'atoms',
    'Short state label.',
    [
      example(
        'Tones',
        () => (
          <>
            <Badge>neutral</Badge>
            <Badge tone="brand">brand</Badge>
            <Badge tone="success">success</Badge>
            <Badge tone="warning">warning</Badge>
          </>
        ),
        '<Badge>neutral</Badge>\n<Badge tone="success">success</Badge>',
      ),
    ],
    [
      ['tone', "'neutral' | 'brand' | 'success' | 'warning'", "'neutral'", 'Color.'],
      ['eyebrow', 'boolean', '', 'Eyebrow style.'],
      CLASSNAME,
      CHILDREN,
    ],
  ),
  entry(
    'count-badge',
    'CountBadge',
    'Display',
    'molecules',
    'done / total. Do not rebuild this if-chain.',
    [
      example(
        'Three states',
        () => (
          <>
            <CountBadge done={0} total={5} />
            <CountBadge done={2} total={5} />
            <CountBadge done={5} total={5} />
          </>
        ),
        '<CountBadge done={2} total={5} />',
      ),
    ],
    [
      ['done', 'number', '', 'Finished items.'],
      ['total', 'number', '', 'All items.'],
      ['emptyLabel', 'string', "'none yet'", 'Label when there is nothing to count.'],
      ['startLabel', 'string', "'start'", 'Label before the first one.'],
    ],
  ),
  entry(
    'progress',
    'Progress',
    'Display',
    'atoms',
    'Percent bar.',
    [
      example(
        'With label',
        () => <Progress percent={62} label="Progress" />,
        '<Progress percent={62} label="Progress" />',
      ),
      example('Small, bar only', () => <Progress percent={40} size="sm" />, '<Progress percent={40} size="sm" />'),
    ],
    [
      ['percent', 'number', '0', 'Clamped to 0–100.'],
      ['label', 'string', '', 'Text before the bar.'],
      ['size', "'sm'", '', 'Thin bar without numbers.'],
    ],
  ),
  entry(
    'card',
    'Card',
    'Display',
    'atoms',
    'The only boxed surface.',
    [
      example(
        'Default and quiet',
        () => (
          <>
            <Card>Default card</Card>
            <Card quiet>Quiet card</Card>
          </>
        ),
        '<Card>Default card</Card>\n<Card quiet>Quiet card</Card>',
      ),
    ],
    [['quiet', 'boolean', '', 'Secondary surface.'], CLASSNAME, CHILDREN],
  ),
  entry(
    'callout',
    'Callout',
    'Display',
    'atoms',
    'A tip or warning inside content.',
    [
      example(
        'Tones',
        () => (
          <>
            <Callout>Info</Callout>
            <Callout tone="warn">Warning</Callout>
          </>
        ),
        '<Callout>Info</Callout>\n<Callout tone="warn">Warning</Callout>',
      ),
    ],
    [['tone', "'info' | 'warn'", "'info'", 'Color.'], CLASSNAME, CHILDREN],
  ),
  entry(
    'notice',
    'Notice',
    'Display',
    'atoms',
    'Page-level message, e.g. not found.',
    [example('Default', () => <Notice>Listening set not found.</Notice>, '<Notice>Listening set not found.</Notice>')],
    [CLASSNAME, ['children', 'node', '', 'Message. Strings are translated.']],
  ),
  entry(
    'section',
    'Section',
    'Display',
    'atoms',
    'Titled block with a lead line.',
    [
      example(
        'Default',
        () => <Section title="Lesson activities" lead="Work from top to bottom." />,
        '<Section title="Lesson activities" lead="Work from top to bottom.">\n  …\n</Section>',
      ),
    ],
    [['title', 'string', '', 'Heading.'], ['lead', 'string', '', 'Line under the heading.'], CHILDREN],
  ),

  entry(
    'skeleton',
    'Skeleton',
    'Loading',
    'atoms',
    'Placeholder. Pass the real width and height.',
    [
      example(
        'Sizes',
        () => (
          <>
            <Skeleton width={160} height={20} />
            <Skeleton width={76} height={44} radius={12} />
          </>
        ),
        '<Skeleton width={160} height={20} />\n<Skeleton width={76} height={44} radius={12} />',
      ),
    ],
    [
      ['width', 'number | string', "'100%'", 'Width.'],
      ['height', 'number | string', '16', 'Height.'],
      ['radius', 'number', '', 'Corner radius.'],
      CLASSNAME,
    ],
  ),
  entry(
    'loading-block',
    'LoadingBlock',
    'Loading',
    'molecules',
    'Wrap skeletons so screen readers hear the wait.',
    [
      example(
        'Default',
        () => (
          <LoadingBlock label="Loading words">
            <Skeleton height={60} radius={12} />
          </LoadingBlock>
        ),
        '<LoadingBlock label="Loading words">\n  <Skeleton height={60} radius={12} />\n</LoadingBlock>',
      ),
    ],
    [['label', 'string', '', 'Read by screen readers.'], CHILDREN],
  ),
  entry(
    'nav-card-skeleton',
    'NavCardSkeleton',
    'Loading',
    'molecules',
    'Waiting version of NavCard.',
    [example('Default', () => <NavCardSkeleton />, '<NavCardSkeleton />')],
    [['lines', 'number', '2', 'Text lines.']],
  ),

  entry(
    'page-header',
    'PageHeader',
    'Navigation',
    'molecules',
    'Top of every screen.',
    [
      example(
        'Default',
        () => <PageHeader eyebrow="Day 1" title="Listening practice" subtitle="4 sets · 100 questions" />,
        '<PageHeader eyebrow="Day 1" title="Listening practice" subtitle="4 sets · 100 questions" />',
      ),
    ],
    [
      ['eyebrow', 'string', '', 'Small line above.'],
      ['title', 'string', '', 'Page title.'],
      ['subtitle', 'string', '', 'Line below.'],
      ['children', 'node', '', 'Actions or progress.'],
    ],
  ),
  entry(
    'nav-card',
    'NavCard',
    'Navigation',
    'molecules',
    'A lesson or activity in a list.',
    [
      example(
        'With progress',
        () => <NavCard href="/kit/nav-card" lead="1" title="Listening practice" meta="12 questions" percent={40} />,
        '<NavCard href="/day/day-1/listen" lead="1" title="Listening practice"\n  meta="12 questions" percent={40} />',
      ),
    ],
    [
      ['href', 'string', '', 'Target. Without it the card is inert.'],
      ['title', 'string', '', 'Title.'],
      ['meta', 'string', '', 'Second line.'],
      ['lead', 'string', '', 'Number or emoji mapped to an icon.'],
      ['percent', 'number', '', 'Shows a small progress bar.'],
      ['art', 'node', '', 'Illustrated layout.'],
      ['artLayout', "'banner' | 'side'", "'banner'", 'Where the art sits.'],
      ['tone', 'string', "'mint'", 'Art background.'],
      ['trailing', 'node', '', 'Right-hand content.'],
      ['empty', 'boolean', '', 'Inert card.'],
    ],
  ),
  entry(
    'step-list',
    'StepList',
    'Navigation',
    'molecules',
    'Question numbers.',
    [
      example(
        'Done, current, wrong',
        StepDemo,
        '<StepList items={questions} currentIndex={index} onPick={setIndex}\n  isDone={(q) => q.correct} isWrong={(q) => q.wrong} />',
      ),
    ],
    [
      ['items', '{ id }[]', '', 'One step each.'],
      ['currentIndex', 'number', '', 'Highlighted step.'],
      ['onPick', '(index) => void', '', 'Jump to a step.'],
      ['isDone', '(item) => boolean', '', 'Green state.'],
      ['isWrong', '(item) => boolean', '', 'Red state.'],
      ['labelOf', '(item) => string', '', 'Text instead of the number.'],
    ],
  ),
  entry(
    'pagination',
    'Pagination',
    'Navigation',
    'molecules',
    'Paged lists.',
    [example('Default', PaginationDemo, '<Pagination page={page} total={20} pageSize={6} onChange={setPage} />')],
    [
      ['page', 'number', '', 'Current page, from 0.'],
      ['total', 'number', '', 'Number of items.'],
      ['pageSize', 'number', '', 'Items per page.'],
      ['onChange', '(page) => void', '', 'Go to a page.'],
    ],
  ),

  entry(
    'speak',
    'Speak',
    'Media',
    'molecules',
    'Pronounce a word: mp3 first, browser voice as fallback.',
    [example('Default', () => <Speak text="reluctant" />, '<Speak text="reluctant" />')],
    [
      ['text', 'string', '', 'Word to say.'],
      ['lang', 'string', "'en-US'", 'Browser voice language.'],
      ['src', 'string', '', 'mp3 URL.'],
      ['label', 'string', '', 'Button text.'],
    ],
  ),
  entry(
    'audio-player',
    'AudioPlayer',
    'Media',
    'molecules',
    'Lesson audio with seek and speed.',
    [example('Without a source', () => <AudioPlayer />, '<AudioPlayer src={set.audio} shortcuts />')],
    [
      ['src', 'string', '', 'Audio URL.'],
      ['autoPlay', 'boolean', '', 'Start on load.'],
      ['loop', 'boolean', '', 'Replay at the end.'],
      ['shortcuts', 'boolean', '', 'Keyboard control.'],
      ['onEnded', '() => void', '', 'Finished.'],
      ['onPlayingChange', '(playing) => void', '', 'Play / pause.'],
    ],
  ),

  entry(
    'modal',
    'Modal',
    'Overlays',
    'organisms',
    'Centered dialog; bottom sheet on phones.',
    [example('Default', ModalDemo, '<Modal open={open} onClose={close} title="Transcript">\n  <p>…</p>\n</Modal>')],
    [
      ['open', 'boolean', '', 'Shown or not.'],
      ['onClose', '() => void', '', 'Escape, backdrop and ×.'],
      ['title', 'string', '', 'Heading.'],
      CHILDREN,
    ],
  ),
  entry(
    'drawer',
    'Drawer',
    'Overlays',
    'organisms',
    'Side panel.',
    [example('Default', DrawerDemo, '<Drawer open={open} onClose={close} label="Menu">\n  …\n</Drawer>')],
    [
      ['open', 'boolean', '', 'Shown or not.'],
      ['onClose', '() => void', '', 'Escape and backdrop.'],
      ['label', 'string', '', 'Accessible name.'],
      CHILDREN,
    ],
  ),

  entry(
    'error-screen',
    'ErrorScreen',
    'Display',
    'templates',
    "A whole screen that failed: wrong address, load failed, signed out, crash. Next's not-found.js and error.js render it; screens use it with errorKind().",
    [
      example(
        'Every kind',
        ErrorScreenDemo,
        "import { errorDetails, errorKind } from '@/api/errors';\n\nif (error) return <ErrorScreen kind={errorKind(error)} onRetry={reload} details={errorDetails(error, 'GET /app/v1/days')} />;",
      ),
    ],
    [
      [
        'kind',
        "'404' | 'offline' | 'server' | 'signedout' | 'slow' | 'crash'",
        "'crash'",
        'Which picture, words and buttons. Get it from errorKind(error).',
      ],
      ['onRetry', 'function', '', 'Adds Try again. For `crash` the default is a page reload.'],
      ['onSignIn', 'function', '', 'Sign in with Google, for kind `signedout`.'],
      ['onBack', 'function', '', 'Go back. Default: the browser back.'],
      ['details', 'string', '', 'Text for support, with a Copy button.'],
      ['compact', 'boolean', 'false', 'Inside a screen instead of a whole page.'],
      ['homeHref', 'string', "'/'", 'Where Go to my lessons leads.'],
    ],
  ),
  entry(
    'inline-error',
    'InlineError',
    'Display',
    'molecules',
    'One part of a screen failed (a list, a board, a card) while the rest still works. Say what failed, offer Try again.',
    [
      example(
        'With retry',
        () => <InlineError what="Could not load the leaderboard." kind="offline" onRetry={() => {}} />,
        '<InlineError what="Could not load the leaderboard." kind={errorKind(error)} onRetry={reload} />',
      ),
    ],
    [
      ['what', 'string', '', 'What could not be done. Translated.'],
      ['kind', 'same as ErrorScreen', "'crash'", 'Picks the second line.'],
      ['onRetry', 'function', '', 'Adds a Try again button.'],
      CLASSNAME,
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
