// The faces the chicken pulls at a wrong answer. Imported, so browsers keep each picture for a year.
import asleep from '@/public/brand/chick-faces/asleep.webp';
import crying from '@/public/brand/chick-faces/crying.webp';
import deadpan from '@/public/brand/chick-faces/deadpan.webp';
import disgusted from '@/public/brand/chick-faces/disgusted.webp';
import dizzy from '@/public/brand/chick-faces/dizzy.webp';
import exhausted from '@/public/brand/chick-faces/exhausted.webp';
import exploding from '@/public/brand/chick-faces/exploding.webp';
import eyeroll from '@/public/brand/chick-faces/eyeroll.webp';
import facepalm from '@/public/brand/chick-faces/facepalm.webp';
import furious from '@/public/brand/chick-faces/furious.webp';
import inspecting from '@/public/brand/chick-faces/inspecting.webp';
import mocking from '@/public/brand/chick-faces/mocking.webp';
import onFire from '@/public/brand/chick-faces/on-fire.webp';
import rollingLaugh from '@/public/brand/chick-faces/rolling-laugh.webp';
import scolding from '@/public/brand/chick-faces/scolding.webp';
import shocked from '@/public/brand/chick-faces/shocked.webp';
import sideEye from '@/public/brand/chick-faces/side-eye.webp';
import slowClap from '@/public/brand/chick-faces/slow-clap.webp';
import smirk from '@/public/brand/chick-faces/smirk.webp';
import soulLeaving from '@/public/brand/chick-faces/soul-leaving.webp';
import stomping from '@/public/brand/chick-faces/stomping.webp';
import tongueOut from '@/public/brand/chick-faces/tongue-out.webp';
import turnedAway from '@/public/brand/chick-faces/turned-away.webp';
import wandSmack from '@/public/brand/chick-faces/wand-smack.webp';

const WRONG_ANSWER_FACES = [
  asleep,
  crying,
  deadpan,
  disgusted,
  dizzy,
  exhausted,
  exploding,
  eyeroll,
  facepalm,
  furious,
  inspecting,
  mocking,
  onFire,
  rollingLaugh,
  scolding,
  shocked,
  sideEye,
  slowClap,
  smirk,
  soulLeaving,
  stomping,
  tongueOut,
  turnedAway,
  wandSmack,
];

/**
 * Hands out the faces like a shuffled bag: one comes back only when all were shown.
 * @param {{src: string}[]} [faces] - The pictures.
 * @param {() => number} [random] - 0 <= n < 1, like Math.random.
 * @returns {{peek: () => {src: string}, take: () => {src: string}}} `peek` is the face shown next, so that it can be
 *   downloaded; `take` shows it.
 */
export function createFaceBag(faces = WRONG_ANSWER_FACES, random = Math.random) {
  let unused = [...faces];
  let next = null;
  let lastTaken = null;

  /**
   * Draws the next face once and keeps it until it is taken.
   * @returns {{src: string}} The face.
   */
  function peek() {
    if (next) return next;
    if (!unused.length) unused = faces.filter((face) => face !== lastTaken);
    [next] = unused.splice(Math.floor(random() * unused.length), 1);
    return next;
  }

  /**
   * Uses the next face up.
   * @returns {{src: string}} The face to show now.
   */
  function take() {
    lastTaken = peek();
    next = null;
    return lastTaken;
  }

  return { peek, take };
}
