'use client';

// Kit entries: shared/ui/molecules.

import { useState } from 'react';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { AudioPlayer } from '@/shared/ui/molecules/AudioPlayer';
import { Breadcrumbs } from '@/shared/ui/molecules/Breadcrumbs';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { ChickFace } from '@/shared/ui/molecules/ChickFace';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { NavCardSkeleton } from '@/shared/ui/molecules/NavCardSkeleton';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { Speak } from '@/shared/ui/molecules/Speak';
import { StepList } from '@/shared/ui/molecules/StepList';
import { CHILDREN, CLASSNAME, entry, example } from './helpers';

const MOOD_PREVIEW_WIDTH = 96;

function PaginationDemo() {
  const [page, setPage] = useState(0);
  return <Pagination page={page} total={20} pageSize={6} onChange={setPage} />;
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

export const MOLECULES_ENTRIES = [
  entry(
    'chick-face',
    'ChickFace',
    'Media',
    'molecules',
    'The mascot in a mood. It fills its container.',
    [
      example(
        'Four moods',
        () => (
          <>
            {['angry', 'grumpy', 'smug', 'kind'].map((mood) => (
              <div key={mood} style={{ width: MOOD_PREVIEW_WIDTH }}>
                <ChickFace mood={mood} />
              </div>
            ))}
          </>
        ),
        '<ChickFace mood="angry" />',
      ),
    ],
    [
      ['mood', "'angry' | 'grumpy' | 'smug' | 'kind'", "'kind'", 'The face drawn over the picture.'],
      ['picture', 'imported image', '', 'Another pose with its own face; nothing is drawn over it.'],
    ],
  ),
  entry(
    'chick-says',
    'ChickSays',
    'Display',
    'molecules',
    'A picture of the chicken with its written line for one screen.',
    [
      example(
        'Empty list',
        () => <ChickSays pose="empty" line="noSavedWords" />,
        '<ChickSays pose="empty" line="noSavedWords" />',
      ),
    ],
    [
      ['pose', 'string', '', 'A key of SCENES in ChickScene.'],
      ['line', 'string', '', 'A key of SCREEN_LINES. Hidden when the chicken is Off.'],
      ['place', "'below' | 'left' | 'right'", "'below'", 'Where the words stand.'],
    ],
  ),
  entry(
    'chick-bubble',
    'ChickBubble',
    'Display',
    'molecules',
    'The mascot saying something.',
    [
      example(
        'Saying a line',
        () => <ChickBubble mood="angry" text="Sai rồi nhé thiên tài. Làm lại." lang="vi" />,
        '<ChickBubble mood="angry" text={line} lang="vi" onTap={sayAgain} />',
      ),
      example(
        'With a button',
        () => <ChickBubble mood="angry" text="Sai rồi." lang="vi" action={<Button size="sm">Share</Button>} />,
        '<ChickBubble mood="angry" text={line} action={<Button size="sm">Share</Button>} />',
      ),
      example('Glaring, no words', () => <ChickBubble mood="grumpy" />, '<ChickBubble mood="grumpy" />'),
    ],
    [
      ['mood', 'same as ChickFace', "'kind'", 'Angry also colours the bubble red.'],
      ['picture', 'imported image', '', 'As in ChickFace.'],
      ['text', 'string', '', 'The words. Without it only the chicken shows.'],
      ['lang', 'string', '', 'Language of the words.'],
      ['onTap', 'function', '', 'The chicken was tapped.'],
      ['tapLabel', 'string', "'Chicken'", 'Accessible name of that button.'],
      ['action', 'node', '', 'One small button under the bubble.'],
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
      example(
        'Compact (work screens)',
        () => <PageHeader compact eyebrow="Day 1" title="Listening practice" subtitle="4 sets · 100 questions" />,
        '<PageHeader compact eyebrow="Day 1" title="Listening practice" subtitle="4 sets · 100 questions" />',
      ),
    ],
    [
      ['eyebrow', 'string', '', 'Small line above.'],
      ['crumbs', 'array', '', 'Breadcrumb items; replaces the eyebrow.'],
      ['title', 'string', '', 'Page title.'],
      ['subtitle', 'string', '', 'Line below.'],
      ['compact', 'boolean', '', 'Work screens: one line, title with eyebrow and subtitle as small meta.'],
      ['children', 'node', '', 'Actions or progress.'],
    ],
  ),
  entry(
    'breadcrumbs',
    'Breadcrumbs',
    'Navigation',
    'molecules',
    'Trail of parent screens above a title. Phone: only "‹ parent".',
    [
      example(
        'Default',
        () => (
          <Breadcrumbs
            items={[
              { label: 'Lessons', href: '/lessons' },
              { label: 'Day 1', href: '/day/day-1' },
              { label: 'Listening practice' },
            ]}
          />
        ),
        "<Breadcrumbs items={[{ label: 'Lessons', href: '/lessons' }, { label: 'Day 1', href: '/day/day-1' }, { label: 'Listening practice' }]} />",
      ),
    ],
    [
      [
        'items',
        '{label, href?, onClick?}[]',
        '',
        'Trail; the last item is the current page. Use onClick when the parent is a state on the same URL.',
      ],
      CLASSNAME,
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
      ['eyebrow', 'string', '', 'Small words above the title.'],
      ['action', 'string', '', 'Looks like a button; the whole card is the link.'],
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
      ['children', 'node', '', 'Extra controls at the end of the row (Transcript, mode switch).'],
      ['onPlayingChange', '(playing) => void', '', 'Play / pause.'],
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
];
