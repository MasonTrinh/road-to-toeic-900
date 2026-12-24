import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Flashcard } from '@/features/vocabulary/components/Flashcard';
import { SwipeFlashcard } from '@/features/vocabulary/components/SwipeFlashcard';
import { notKnownYet } from '@/features/vocabulary/rules/filters';

const WHOLE = 100; // percent

/**
 * Stop 2: the lessons' flashcards, saved words first.
 * @param {{words: object[], vocab: object, setVocab: (id: string, status: string|null) => void, onDone: () => void}} props -
 *   The deck, each word's status, how to change it, and what the first "Known" does.
 * @returns {JSX.Element} The demo.
 */
export function CardsDemo({ words, vocab, setVocab, onDone }) {
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [starred, setStarred] = useState({});
  const deck = notKnownYet(words, vocab);
  const card = deck[cursor % Math.max(deck.length, 1)];
  const known = words.length - deck.length;

  /**
   * Marks the card on top; an unknown card stays in the deck, so the next one is shown.
   * @param {'known'|'unknown'} status - The choice.
   * @returns {void}
   */
  function mark(status) {
    setFlipped(false);
    setVocab(card.id, status);
    if (status === 'known') onDone();
    else setCursor(cursor + 1);
  }

  return (
    <div className="lp-cards">
      <Progress percent={(known / words.length) * WHOLE} label={`${known} / ${words.length} Known`} />
      {card ? (
        <div className="flashcard-stage">
          <SwipeFlashcard cardId={card.id} onMark={mark}>
            <Flashcard
              card={card}
              flipped={flipped}
              starred={Boolean(starred[card.id])}
              onFlip={() => setFlipped(!flipped)}
              onToggleStar={() => setStarred({ ...starred, [card.id]: !starred[card.id] })}
            />
          </SwipeFlashcard>
          <div className="row lp-center">
            <Button variant="danger" onClick={() => mark('unknown')}>
              ← Still learning
            </Button>
            <Button variant="success" onClick={() => mark('known')}>
              Known →
            </Button>
          </div>
        </div>
      ) : (
        <div className="card lp-alldone">
          <h3>You have reviewed all {words.length} words</h3>
          <Button variant="primary" onClick={() => words.forEach((word) => setVocab(word.id, null))}>
            ↺ Review all words
          </Button>
        </div>
      )}
    </div>
  );
}
