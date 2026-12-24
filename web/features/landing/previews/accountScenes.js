import { Progress } from '@/shared/ui/atoms/Progress';
import { PALETTES } from '@/features/appearance/palettes';
import { PACE } from './pace';

const BEFORE = 30; // percent, the sample lesson
const AFTER = 60; // percent, the sample lesson
const ROW_HEIGHT = 58; // px, one leaderboard row with its gap
const MY_POINTS = [32, 39, 45];
const RIVALS = [
  { name: 'Learner A', points: 48 }, // clean-code-ok: a sample
  { name: 'Learner B', points: 41 }, // clean-code-ok: a sample
]; // clean-code-ok: sample names and points

export const ACCOUNT_SCENES = {
  'progress-sync': {
    tone: 'sky',
    steps: [
      { ms: PACE.step, caption: 'Study on your laptop', laptop: BEFORE, phone: 0 },
      { ms: PACE.step, caption: 'Sign in with Google', laptop: AFTER, phone: 0 },
      {
        ms: PACE.step,
        caption: 'Your progress is saved to your account',
        laptop: AFTER,
        phone: 0,
        isSending: true,
      },
      { ms: PACE.read, caption: 'Pick up on your phone', laptop: AFTER, phone: AFTER, isTelling: true },
    ],
    draw: ({ laptop, phone, isSending }) => (
      <div className="sc-pane sc-sync">
        <div className="sc-laptop">
          <div>
            <b>{'Lesson 3'}</b>
            <Progress percent={laptop} />
          </div>
        </div>
        <span className="sc-dots" data-on={isSending}>
          <i />
          <i />
          <i />
        </span>
        <div className="sc-phone">
          <div>
            <b>{'Lesson 3'}</b>
            <Progress percent={phone} />
          </div>
        </div>
      </div>
    ),
  },
  leaderboard: {
    tone: 'lemon',
    steps: [
      { ms: PACE.step, caption: 'A point for each word you know' },
      { ms: PACE.step, caption: 'And each question you get right' },
      { ms: PACE.read, caption: 'Sample names and points', isTelling: true },
    ],
    draw: (step, index) => <SampleBoard points={MY_POINTS[index]} />,
  },
  appearance: {
    tone: 'rose',
    steps: PALETTES.map((palette, position) => ({
      ms: PACE.step,
      caption: palette.label,
      palette,
      isTelling: position === 2,
    })),
    draw: ({ palette }) => (
      <div className="sc-pane sc-paint" style={{ '--c': palette.color, '--l': palette.tint }}>
        <div className="sc-paint-head" />
        <div className="sc-paint-body">
          <i />
          <i />
          <i />
        </div>
        <div className="sc-paint-foot">
          <i />
          <b />
        </div>
      </div>
    ),
  },
};

/**
 * A made-up leaderboard where the visitor climbs. The rows keep their order in the page and slide to their place.
 * @param {{points: number}} props - The visitor's points.
 * @returns {JSX.Element} The board.
 */
function SampleBoard({ points }) {
  const rows = [...RIVALS, { name: 'You', points, isMe: true }];
  const ranking = [...rows].sort((first, second) => second.points - first.points).map((row) => row.name);
  return (
    <div className="sc-pane sc-board">
      {rows.map((row) => {
        const place = ranking.indexOf(row.name);
        return (
          <div
            key={row.name}
            className="sc-row"
            data-on={row.isMe}
            style={{ transform: `translateY(${place * ROW_HEIGHT}px)` }}
          >
            <b>{place + 1}</b>
            <b>{row.name}</b>
            <span>{row.points} points</span>
          </div>
        );
      })}
    </div>
  );
}
