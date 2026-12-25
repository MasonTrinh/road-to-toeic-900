'use client';

import { keepPicture, previewProps } from '@/shared/lib/pictures';
import { pictureOnPage } from '@/shared/lib/sketchPictures';
import { useDrawnPicture } from '@/shared/lib/pictureStyle';
// Imported, not linked by address: the build names each file, so browsers keep it for a year.
import asleep from '@/public/brand/chick-faces/asleep.webp';
import dizzy from '@/public/brand/chick-faces/dizzy.webp';
import slowClap from '@/public/brand/chick-faces/slow-clap.webp';
import smirk from '@/public/brand/chick-faces/smirk.webp';
import hello from '@/public/brand/chick-hello.webp';
import empty from '@/public/brand/chick-scenes/empty.webp';
import exam from '@/public/brand/chick-scenes/exam.webp';
import lost from '@/public/brand/chick-scenes/lost.webp';
import trophy from '@/public/brand/chick-scenes/trophy.webp';
import unplugged from '@/public/brand/chick-scenes/unplugged.webp';
import cards from '@/public/brand/chick-scenes/cards.webp';
import climb from '@/public/brand/chick-scenes/climb.webp';
import game from '@/public/brand/chick-scenes/game.webp';
import blastGame from '@/public/brand/chick-scenes/game-blast.webp';
import blocksGame from '@/public/brand/chick-scenes/game-blocks.webp';
import matchGame from '@/public/brand/chick-scenes/game-match.webp';
import meaningGame from '@/public/brand/chick-scenes/game-meaning.webp';
import spellGame from '@/public/brand/chick-scenes/game-spell.webp';
import sprintGame from '@/public/brand/chick-scenes/game-sprint.webp';
import letter from '@/public/brand/chick-scenes/letter.webp';
import listening from '@/public/brand/chick-scenes/listening.webp';
import lookup from '@/public/brand/chick-scenes/lookup.webp';
import painter from '@/public/brand/chick-scenes/painter.webp';
import photo from '@/public/brand/chick-scenes/photo.webp';
import push from '@/public/brand/chick-scenes/push.webp';
import quiz from '@/public/brand/chick-scenes/quiz.webp';
import theory from '@/public/brand/chick-scenes/theory.webp';
import write from '@/public/brand/chick-scenes/write.webp';

const SCENES = {
  asleep,
  dizzy,
  empty,
  exam,
  hello,
  lost,
  'slow-clap': slowClap,
  smirk,
  trophy,
  unplugged,
  cards,
  climb,
  game,
  letter,
  listening,
  lookup,
  painter,
  photo,
  push,
  quiz,
  theory,
  write,
  'game-blast': blastGame,
  'game-blocks': blocksGame,
  'game-match': matchGame,
  'game-meaning': meaningGame,
  'game-spell': spellGame,
  'game-sprint': sprintGame,
};

/**
 * The mascot doing something: the picture on a card, a header or a status screen. The size comes from CSS, so the page
 * does not move when the picture arrives; a blurred preview stands there until then. Decoration only.
 * @param {{pose: string, className?: string}} props - `pose` is a key of SCENES.
 * @returns {JSX.Element} The picture.
 */
export function ChickScene({ pose, className = '' }) {
  const picture = useDrawnPicture(SCENES[pose]);
  const { src, width, height } = picture;
  return (
    <img
      key={pose} // another pose starts with its own preview
      {...previewProps(picture)}
      className={`learning-art chick-scene ${className}`}
      src={src}
      width={width}
      height={height}
      decoding="sync" // drawn in the same frame as the words
      alt=""
      draggable="false"
    />
  );
}

/**
 * Downloads a picture before it is needed: the one for "no connection" cannot be fetched once the connection is gone.
 * @param {string} pose - A key of SCENES.
 * @param {'low'|'auto'} [priority] - `low` for a screen that may never be opened.
 * @returns {Promise<void>} When it can be drawn, or has failed: its screen asks for it again.
 */
export function keepChickScene(pose, priority) {
  return keepPicture(pictureOnPage(SCENES[pose]), priority).catch(() =>
    console.warn('A chicken picture was not downloaded ahead:', pose),
  );
}
