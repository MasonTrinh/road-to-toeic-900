import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { CardsDemo } from '../demos/CardsDemo';
import { ExamDemo } from '../demos/ExamDemo';
import { GAME_LINES, GamesDemo } from '../demos/GamesDemo';
import { ListeningDemo } from '../demos/ListeningDemo';
import { wordOfId } from '../rules/sampleContent';
import { LESSONS_HREF } from '../rules/visitor';
import { tellChick } from '../state/chickEvents';
import { RevealTitle } from './RevealTitle';
import { RoadStop } from './RoadStop';
import { SummitFlag } from './SummitFlag';

const STOP = { email: 1, cards: 2, games: 3, listening: 4, exam: 5 }; // clean-code-ok: numbers on the road
const STOP_COUNT = Object.keys(STOP).length;

/**
 * Stops 2 to 5: the words saved in the email come back in flashcards, a game, a recording and a short test.
 * @param {{learning: object}} props - From state/useSampleLearning.js.
 * @returns {JSX.Element} The road.
 */
export function WordRoad({ learning }) {
  const { saved, words, vocab, setVocab, done, finish } = learning;
  const [game, setGame] = useState('blocks');
  const lastSaved = saved.at(-1);
  const tried = Object.keys(done).length;

  /**
   * Puts a missed word back in the flashcards.
   * @param {string} id - The word's sample id.
   * @returns {void}
   */
  function missWord(id) {
    tellChick('oops', { say: GAME_LINES[game].miss });
    setVocab(id, 'unknown');
  }

  return (
    <div id="try" className="lp-road">
      <RoadStop
        no={STOP.cards}
        done={done[STOP.cards]}
        title="Recall it with a flashcard"
        say={
          lastSaved ? `What does “${wordOfId(lastSaved)}” mean? Flip to check.` : 'What does it mean? Flip to check.'
        }
        tone="peach"
        bend="right"
        perch="cards"
      >
        <CardsDemo words={words} vocab={vocab} setVocab={setVocab} onDone={() => finish(STOP.cards)} />
      </RoadStop>
      <RoadStop
        no={STOP.games}
        done={done[STOP.games]}
        title="Play with the same words"
        say={GAME_LINES[game].say}
        tone="mint"
        bend="left"
      >
        <GamesDemo
          words={words}
          game={game}
          setGame={setGame}
          onMiss={missWord}
          onDone={(isRight) => finish(STOP.games, isRight)}
        />
      </RoadStop>
      <RoadStop
        no={STOP.listening}
        done={done[STOP.listening]}
        title="Catch it in a recording"
        say="Press play, then choose the best response."
        tone="sky"
        bend="right"
      >
        <ListeningDemo onDone={() => finish(STOP.listening)} />
      </RoadStop>
      <RoadStop
        no={STOP.exam}
        done={done[STOP.exam]}
        title="Use it against the clock"
        say="Three questions, 45 seconds each. Ready?"
        tone="rose"
        bend="left"
      >
        <ExamDemo onDone={() => finish(STOP.exam)} />
      </RoadStop>
      <div className="lp-end">
        <SummitFlag />
        <div>
          <RevealTitle>{tried ? `You tried ${tried} of ${STOP_COUNT} stops` : 'That is the whole loop'}</RevealTitle>
          <p>Real lessons run the same way, with their own words, recordings and questions.</p>
          <Button variant="primary" href={LESSONS_HREF}>
            Start learning
          </Button>
        </div>
      </div>
    </div>
  );
}
