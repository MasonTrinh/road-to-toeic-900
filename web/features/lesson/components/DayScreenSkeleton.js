'use client';

import { usePathname } from 'next/navigation';
import { GameSkeleton } from '@/features/game/components/GameSkeleton';
import { QuestionSkeleton } from '@/features/questions/QuestionSkeleton';
import { FlashcardsSkeleton } from '@/features/vocabulary/components/FlashcardsSkeleton';
import { VocabTableSkeleton } from '@/features/vocabulary/components/VocabTableSkeleton';
import { Section } from '@/shared/ui/atoms/Section';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { usePageSize } from '@/shared/ui/hooks/usePageSize';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

/** How many placeholders each screen shape draws: about what a lesson has, so the page barely moves. */
const OVERVIEW_CARDS = 6;
const SET_CARDS = 3;
const TABLE_ROWS = 6;
const PHONE_TABLE_ROWS = 3;

/** Sizes of the grey blocks, matching the text they stand for. */
const EYEBROW = { width: 90, height: 13 };
const TITLE = { width: '60%', height: 34 };
const SUBTITLE = { width: '42%', height: 15 };
const CARD_TITLE = { width: '65%', height: 18 };
const CARD_META = { width: '90%', height: 13 };
const PANEL = { height: 360, radius: 14 };
const SEARCH_BAR = { height: 44, radius: 12 };
// Grey bar, not a 0% meter: the learner's real percent is not known yet.
const PROGRESS_BAR = { height: 20, radius: 'var(--radius-full)' };

/**
 * Placeholder shaped like the lesson screen at the current address: overview, set list, word
 * table, game or panel.
 *
 * @returns {JSX.Element} the loading state of that screen
 */
export function DayScreenSkeleton() {
  const [, , , section, setId] = usePathname().split('/');
  const tableRows = usePageSize(TABLE_ROWS, PHONE_TABLE_ROWS);

  if (section === 'game') return <GameSkeleton />;
  if (section === 'cards') return <FlashcardsSkeleton />;
  if (setId) return <QuestionSkeleton />;

  const isSetList = (section === 'listen' || section === 'exercises') && !setId;
  return (
    <LoadingBlock label="Loading lesson content">
      <div className="page-head">
        <Skeleton {...EYEBROW} />
        <Skeleton {...TITLE} style={{ margin: 'var(--space-3) 0' }} />
        <Skeleton {...SUBTITLE} />
        {!section && (
          <div style={{ marginTop: 'var(--space-5)' }}>
            <Skeleton {...PROGRESS_BAR} />
          </div>
        )}
      </div>
      {!section && (
        // The heading is fixed text, so it is the real one: the cards below start where they will stay.
        <Section
          title="Lesson activities"
          lead="Work from top to bottom: start with theory and finish with listening practice."
        >
          <CardGridSkeleton className="lesson-activity-grid" count={OVERVIEW_CARDS} />
        </Section>
      )}
      {isSetList && <CardGridSkeleton className="set-collection" count={SET_CARDS} />}
      {section === 'vocab' && (
        <>
          <Skeleton {...SEARCH_BAR} />
          <VocabTableSkeleton rows={tableRows} />
        </>
      )}
      {section && section !== 'vocab' && !isSetList && <Skeleton {...PANEL} />}
    </LoadingBlock>
  );
}

/**
 * Same classes as the real illustrated NavCard, so columns and card height follow the same CSS.
 *
 * @param {object} props
 * @param {string} props.className - grid class of the screen it stands for
 * @param {number} props.count - cards to draw
 * @returns {JSX.Element} the placeholder grid
 */
function CardGridSkeleton({ className, count }) {
  return (
    <div className={`activity-grid ${className}`} data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="nav-card nav-illustrated nav-art-banner nav-card-skeleton">
          <span className="nav-card-art">
            <Skeleton height="100%" />
          </span>
          <span className="body">
            <Skeleton {...CARD_TITLE} />
            <Skeleton {...CARD_META} />
          </span>
        </div>
      ))}
    </div>
  );
}
