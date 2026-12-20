'use client';

// Kit entries: shared/ui/atoms.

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
import { CHILDREN, CLASSNAME, entry, example } from './helpers';

function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Switch checked={on} onChange={() => setOn(!on)}>
      Auto replay
    </Switch>
  );
}

/**
 * Demo of the Select.
 * @param {{size?: string}} props - `size` is passed through.
 * @returns {JSX.Element} A small stateful Select.
 */
function SelectDemo({ size }) {
  const [value, setValue] = useState('3');
  return (
    <Select size={size} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Delay">
      <option value="2">2 seconds</option>
      <option value="3">3 seconds</option>
      <option value="5">5 seconds</option>
    </Select>
  );
}

function StarDemo() {
  const [on, setOn] = useState(false);
  return <StarToggle on={on} label="Star" onClick={() => setOn(!on)} />;
}

export const ATOMS_ENTRIES = [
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
            <Button variant="ghost">Ghost</Button>
          </>
        ),
        '<Button variant="primary">Primary</Button>\n<Button>Default</Button>\n<Button variant="quiet">Quiet</Button>\n<Button variant="ghost">Ghost</Button>',
      ),
      example(
        'Size and state',
        () => (
          <>
            <Button>Medium 40px</Button>
            <Button size="sm">Small 32px</Button>
            <Button disabled>Disabled</Button>
          </>
        ),
        '<Button>Medium 40px</Button>\n<Button size="sm">Small 32px</Button>\n<Button disabled>Disabled</Button>',
      ),
      example(
        'As a link',
        () => <Button href="/kit">Back to overview</Button>,
        '<Button href="/kit">Back to overview</Button>',
      ),
    ],
    [
      ['variant', "'default' | 'primary' | 'quiet' | 'ghost'", "'default'", 'Visual weight.'],
      ['size', "'md' | 'sm'", "'md'", 'md is 40px, sm is 32px.'],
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
        'Sizes: sm, md',
        () => (
          <>
            <IconButton aria-label="Close">
              <Icon name="close" />
            </IconButton>
            <IconButton size="md" aria-label="Settings">
              <Icon name="settings" />
            </IconButton>
          </>
        ),
        '<IconButton aria-label="Close">\n  <Icon name="close" />\n</IconButton>\n<IconButton size="md" aria-label="Settings">…</IconButton>',
      ),
    ],
    [
      ['size', "'sm' | 'md'", "'sm'", 'sm is 32px, md is 40px.'],
      ['aria-label', 'string', '', 'Required: the accessible name.'],
      CLASSNAME,
      CHILDREN,
    ],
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
      example(
        'Small',
        () => <SelectDemo size="sm" />,
        '<Select size="sm" value={delay} onChange={onChange} aria-label="Delay">…</Select>',
      ),
    ],
    [
      ['size', "'md' | 'sm'", "'md'", 'md is a 40px trigger, sm a 32px trigger with 32px rows.'],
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
];
