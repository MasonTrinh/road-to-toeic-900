import { useEffect, useState } from 'react';
import furious from '@/public/brand/chick-big/furious.webp';
import sideEye from '@/public/brand/chick-big/side-eye.webp';
import slowClap from '@/public/brand/chick-big/slow-clap.webp';
import smirk from '@/public/brand/chick-big/smirk.webp';
import { keepPicture } from '@/shared/lib/pictures';
import { pictureOnPage } from '@/shared/lib/sketchPictures';
import { DARE } from '../rules/tileLandingTexts';
import { BigChick } from './BigChick';

const FACES = { waiting: sideEye, wrong: furious, right: smirk, rightAtLast: slowClap };
const BLANK = '_______';

/**
 * One question to get wrong before anything else, and the chicken's opinion about it.
 * @returns {JSX.Element} The chicken with its line, and the question.
 */
export function TileDare() {
  const [isWrong, setWrong] = useState(false);
  const [isRight, setRight] = useState(false);
  const mood = isRight ? (isWrong ? 'rightAtLast' : 'right') : isWrong ? 'wrong' : 'waiting';

  // The answer must change the face at once.
  useEffect(() => {
    Object.values(FACES).forEach((face) =>
      keepPicture(pictureOnPage(face), 'low').catch(() => console.warn('A chicken picture was not downloaded ahead.')),
    );
  }, []);

  return (
    <div className="tile-dare">
      <div className="tile-dare-chick">
        <p lang="vi" aria-live="polite">
          {DARE.lines[mood]}
        </p>
        <BigChick picture={FACES[mood]} isFirst />
      </div>
      <div className="tile-dare-ask">
        <p>
          {DARE.before}
          <span>{isRight ? DARE.answer : BLANK}</span>
          {DARE.after}
        </p>
        <div>
          <button
            type="button"
            className="answer-option"
            data-state={isRight ? 'correct' : undefined}
            disabled={isRight}
            onClick={() => setRight(true)}
          >
            <span className="answer-option-key">A</span>
            <span className="answer-option-text">{DARE.answer}</span>
          </button>
          <button
            type="button"
            className="answer-option"
            data-state={isWrong ? 'wrong' : undefined}
            disabled={isRight || isWrong}
            onClick={() => setWrong(true)}
          >
            <span className="answer-option-key">B</span>
            <span className="answer-option-text">{DARE.mistake}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
