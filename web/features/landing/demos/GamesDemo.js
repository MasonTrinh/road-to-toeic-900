import { useEffect, useState } from 'react';
import { SegmentedControl } from '@/shared/ui/molecules/SegmentedControl';
import { BlockPuzzle } from '@/features/game/blocks/BlockPuzzleGame';
import { MatchGame } from '@/features/game/match/MatchGame';

const MATCH_WORDS = 4; // pairs on the board: eight cards fit the panel
const GAMES = [
  { value: 'blocks', label: 'Word blocks' },
  { value: 'match', label: 'Match the cards' },
];

/** What the chick says at this stop, per game. */
export const GAME_LINES = {
  blocks: { say: 'Drag blocks to fill a row, then answer a word!', miss: 'Not quite. It’s back in your cards!' },
  match: { say: 'Match the pairs. Misses go back to your cards!', miss: 'Not a pair. Try another!' },
};

/**
 * Stop 3: two of the vocabulary games with the visitor's words.
 * @param {{words: object[], game: string, setGame: (game: string) => void, onMiss: (id: string) => void, onDone: (correct: boolean) => void}} props -
 *   The words, the chosen game, what a miss does, and what the first answer or a cleared board does.
 * @returns {JSX.Element} The demo.
 */
export function GamesDemo({ words, game, setGame, onMiss, onDone }) {
  // The boards are shuffled at random, so they cannot be drawn on the server.
  const [isMounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const pairs = words.slice(0, MATCH_WORDS);
  const shared = { accent: 'us', onHome: stay, onMiss: (word) => onMiss(word.id) };
  return (
    <div>
      <SegmentedControl aria-label="Game" value={game} onChange={setGame} items={GAMES} />
      <div className="arcade lp-game" data-game={game}>
        {isMounted && game === 'blocks' && <BlockPuzzle {...shared} words={words} onAnswer={onDone} />}
        {isMounted && game === 'match' && (
          <MatchGame
            {...shared}
            key={pairs.map((word) => word.id).join()}
            words={pairs}
            onFinish={() => onDone(true)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * "Back to games" is hidden here (styles/landing.css): there is no list of games to go back to.
 * @returns {void}
 */
function stay() {}
