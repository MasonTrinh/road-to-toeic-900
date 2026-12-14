'use client';

// Bộ kit giao diện (/kit, chỉ chạy local): component THẬT của app, không phải bản vẽ.
// Thêm component vào shared/ui thì thêm một <Item> ở đây và một dòng trong docs/ui-kit.md
// (scripts/test-ui-kit.mjs sẽ nhắc). Chữ trên trang này cố ý không dịch.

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
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { Speak } from '@/shared/ui/molecules/Speak';
import { StepList } from '@/shared/ui/molecules/StepList';
import { Drawer } from '@/shared/ui/organisms/Drawer';
import { Modal } from '@/shared/ui/organisms/Modal';

const COLORS = ['brand', 'brand-surface', 'surface', 'surface-sunken', 'text', 'text-muted', 'border', 'success', 'warning', 'danger'];
const SPACES = [1, 2, 3, 4, 5, 6];
const STEPS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

function Item({ name, from, use, children }) {
  return (
    <Card>
      <h3 className="kit-name">{name}</h3>
      <code className="kit-from">{from}</code>
      <p className="caption">{use}</p>
      <div className="kit-demo">{children}</div>
    </Card>
  );
}

export function KitScreen() {
  const [choice, setChoice] = useState('3');
  const [on, setOn] = useState(true);
  const [star, setStar] = useState(false);
  const [page, setPage] = useState(0);
  const [step, setStep] = useState(0);
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const atom = (name) => `shared/ui/atoms/${name}`;
  const molecule = (name) => `shared/ui/molecules/${name}`;
  const organism = (name) => `shared/ui/organisms/${name}`;

  return (
    <div className="kit">
      <PageHeader eyebrow="Local only" title="UI kit" subtitle="Use these before writing anything new. Rules: docs/ui-kit.md" />

      <Section title="Tokens" lead="Colors and spacing come from styles/tokens.css. Change the palette in Settings to check every theme." />
      <div className="kit-swatches">
        {COLORS.map((name) => <div key={name}><span style={{ background: `var(--${name})` }} /><code>--{name}</code></div>)}
      </div>
      <div className="kit-spaces">
        {SPACES.map((n) => <div key={n}><span style={{ width: `var(--space-${n})` }} /><code>--space-{n}</code></div>)}
      </div>

      <Section title="Actions" />
      <div className="kit-grid">
        <Item name="Button" from={atom('Button')} use="Every text button and button-like link. One primary per screen.">
          <Button variant="primary">Primary</Button><Button>Default</Button><Button variant="quiet">Quiet</Button><Button size="sm">Small</Button><Button disabled>Disabled</Button>
        </Item>
        <Item name="ButtonGroup" from={atom('ButtonGroup')} use="A row of related actions.">
          <ButtonGroup align="end"><Button variant="quiet">Cancel</Button><Button variant="primary">Save</Button></ButtonGroup>
        </Item>
        <Item name="IconButton" from={atom('IconButton')} use="Icon-only action. Always give an aria-label.">
          <IconButton aria-label="Close"><Icon name="close" /></IconButton><IconButton aria-label="Settings"><Icon name="settings" /></IconButton>
        </Item>
        <Item name="StarToggle" from={atom('StarToggle')} use="Star a word.">
          <StarToggle on={star} label="Star" onClick={() => setStar(!star)} />
        </Item>
        <Item name="Icon" from={atom('Icon')} use="Line icons. Add a path to this file instead of pasting an SVG.">
          {['book', 'cards', 'headphones', 'game', 'pen', 'list', 'home', 'exam', 'speaker', 'globe'].map((name) => <Icon key={name} name={name} />)}
        </Item>
      </div>

      <Section title="Forms" />
      <div className="kit-grid">
        <Item name="Input" from={atom('Input')} use="Single-line text."><Input placeholder="Search words…" aria-label="Search" /></Item>
        <Item name="Textarea" from={atom('Textarea')} use="Multi-line text."><Textarea placeholder="Notes" aria-label="Notes" /></Item>
        <Item name="Select" from={atom('Select')} use="Pick one. Never a native select or a long radio list.">
          <Select value={choice} onChange={(e) => setChoice(e.target.value)} aria-label="Delay"><option value="2">2 seconds</option><option value="3">3 seconds</option><option value="5">5 seconds</option></Select>
        </Item>
        <Item name="Switch" from={atom('Switch')} use="On / off."><Switch checked={on} onChange={() => setOn(!on)}>Auto replay</Switch></Item>
      </div>

      <Section title="Status and containers" />
      <div className="kit-grid">
        <Item name="Badge" from={atom('Badge')} use="Short state label."><Badge>neutral</Badge><Badge tone="brand">brand</Badge><Badge tone="success">success</Badge><Badge tone="warning">warning</Badge></Item>
        <Item name="CountBadge" from={molecule('CountBadge')} use="done / total. Do not rebuild this if-chain."><CountBadge done={0} total={5} /><CountBadge done={2} total={5} /><CountBadge done={5} total={5} /></Item>
        <Item name="Progress" from={atom('Progress')} use="Percent bar."><Progress percent={62} label="Progress" /></Item>
        <Item name="Card" from={atom('Card')} use="The only boxed surface. quiet for secondary."><Card quiet>Quiet card</Card></Item>
        <Item name="Callout" from={atom('Callout')} use="A tip or warning inside content."><Callout>Info</Callout><Callout tone="warn">Warning</Callout></Item>
        <Item name="Notice" from={atom('Notice')} use="Page-level message, e.g. not found."><Notice>Listening set not found.</Notice></Item>
        <Item name="Section" from={atom('Section')} use="Titled block with a lead line."><Section title="Title" lead="Lead text" /></Item>
      </div>

      <Section title="Loading, empty, undo" lead="Every async screen needs all of: skeleton the size of the real thing, empty, error with retry." />
      <div className="kit-grid">
        <Item name="Skeleton" from={atom('Skeleton')} use="Placeholder. Pass the real width and height."><Skeleton width={160} height={20} /><Skeleton width={76} height={44} radius={12} /></Item>
        <Item name="LoadingBlock" from={molecule('LoadingBlock')} use="Wrap skeletons so screen readers hear the wait."><LoadingBlock label="Loading words"><Skeleton height={60} radius={12} /></LoadingBlock></Item>
        <Item name="NavCardSkeleton" from={molecule('NavCardSkeleton')} use="Waiting version of NavCard."><NavCardSkeleton /></Item>
        <Item name=".empty-state" from="styles/words.css" use="Nothing yet: say what to do next."><div className="empty-state"><h3>No saved words yet</h3><p>Select a word to look it up.</p></div></Item>
        <Item name=".undo-bar" from="styles/words.css" use="After a delete. Prefer undo over a confirm dialog."><div className="undo-bar"><span>Removed “reluctant”.</span><Button size="sm">Undo</Button></div></Item>
        <Item name=".setting-row" from="styles/appearance.css" use="One setting: name left, control right."><div className="setting-row"><div><strong>Auto replay</strong><small>Play the audio again.</small></div><Switch checked={on} onChange={() => setOn(!on)} /></div></Item>
      </div>

      <Section title="Navigation and media" />
      <div className="kit-grid">
        <Item name="PageHeader" from={molecule('PageHeader')} use="Top of every screen (see the top of this page).">eyebrow · title · subtitle · actions</Item>
        <Item name="NavCard" from={molecule('NavCard')} use="A lesson or activity in a list."><NavCard href="/kit" lead="1" title="Listening practice" meta="12 questions" percent={40} /></Item>
        <Item name="StepList" from={molecule('StepList')} use="Question numbers."><StepList items={STEPS} currentIndex={step} onPick={setStep} isDone={(s) => s.id === 'a'} isWrong={(s) => s.id === 'c'} /></Item>
        <Item name="Pagination" from={molecule('Pagination')} use="Paged lists."><Pagination page={page} total={20} pageSize={6} onChange={setPage} /></Item>
        <Item name="Speak" from={molecule('Speak')} use="Pronounce a word: mp3 first, browser voice as fallback."><Speak text="reluctant" /></Item>
        <Item name="AudioPlayer" from={molecule('AudioPlayer')} use="Lesson audio with seek and speed."><AudioPlayer /></Item>
      </div>

      <Section title="Overlays" />
      <div className="kit-grid">
        <Item name="Modal" from={organism('Modal')} use="Centered dialog; bottom sheet on phones."><Button onClick={() => setModal(true)}>Open modal</Button></Item>
        <Item name="Drawer" from={organism('Drawer')} use="Side panel."><Button onClick={() => setDrawer(true)}>Open drawer</Button></Item>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="Modal title"><p>Content</p></Modal>
      <Drawer open={drawer} onClose={() => setDrawer(false)} label="Kit drawer"><Button onClick={() => setDrawer(false)}>Close</Button></Drawer>
    </div>
  );
}
