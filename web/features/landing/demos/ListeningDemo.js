import { useState } from 'react';
import { Switch } from '@/shared/ui/atoms/Switch';
import { AudioPlayer } from '@/shared/ui/molecules/AudioPlayer';
import { DictationPanel } from '@/features/listening/DictationPanel';
import { QuestionCards } from '@/features/questions/QuestionCards';
import { LISTENING_QUESTION } from '../rules/sampleContent';
import { tellChick } from '../state/chickEvents';

const PART_2_LETTERS = ['A', 'B', 'C'];

/**
 * Stop 4: one Part 2 question. Choose an answer, or switch to dictation.
 * @param {{onDone: () => void}} props - What the right answer does.
 * @returns {JSX.Element} The demo.
 */
export function ListeningDemo({ onDone }) {
  const [result, setResult] = useState(null);
  const [isWriting, setWriting] = useState(false);
  const [text, setText] = useState('');

  /**
   * Marks the chosen answer.
   * @param {object} question - The question.
   * @param {object} _ - Unused: the last result.
   * @param {string} letter - The choice.
   * @returns {void}
   */
  function pick(question, _, letter) {
    const correct = letter === question.answer;
    setResult({ picked: letter, correct, tries: (result?.tries || 0) + 1 });
    if (correct) onDone();
    else tellChick('oops', { say: 'Not that one. Listen again!' });
  }

  return (
    <div className="lp-listen">
      <div className="clip-player">
        <AudioPlayer src={LISTENING_QUESTION.audio} shortcuts>
          <Switch checked={isWriting} onChange={() => setWriting(!isWriting)}>
            Dictation
          </Switch>
        </AudioPlayer>
      </div>
      {isWriting ? (
        <div className="card stack">
          <DictationPanel item={LISTENING_QUESTION} value={text} onChange={setText} />
        </div>
      ) : (
        <QuestionCards
          questions={[LISTENING_QUESTION]}
          letters={PART_2_LETTERS}
          resultOf={() => result}
          onPick={pick}
          practice
        />
      )}
    </div>
  );
}
