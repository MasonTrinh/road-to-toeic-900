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

const PICTURE_BY_NAME = {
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
};
/** `name` finds the large copy of the same face for the story picture (features/share). */
const WRONG_ANSWER_FACES = Object.entries(PICTURE_BY_NAME).map(([name, picture]) => ({ ...picture, name }));

const FACES_AHEAD = 3; // so quick wrong answers in a row find theirs downloaded; about 10 KB each

/**
 * Hands out the faces like a shuffled bag: one comes back only when all were shown. A face is handed out only when it
 * can be drawn whole at once, so none appears late or bit by bit.
 * @param {(face: {src: string}) => Promise<void>} [load] - Resolves when the picture is ready to draw.
 * @param {{src: string}[]} [faces] - The pictures.
 * @param {() => number} [random] - 0 <= n < 1, like Math.random.
 * @returns {{prepare: () => void, take: () => ?{src: string}}} `prepare` downloads the next faces; `take` gives one to
 *   show now, null when none is ready.
 */
export function createFaceBag(load = loadPicture, faces = WRONG_ANSWER_FACES, random = Math.random) {
  const readyFaces = new Set();
  let unused = [...faces];
  let upcoming = [];

  /**
   * Draws the next faces and downloads those not here yet; a failed one is tried again at the next call.
   * @returns {void}
   */
  function prepare() {
    while (upcoming.length < FACES_AHEAD) {
      if (!unused.length) unused = faces.filter((face) => !upcoming.includes(face));
      upcoming.push(...unused.splice(Math.floor(random() * unused.length), 1));
    }
    upcoming
      .filter((face) => !readyFaces.has(face))
      .forEach((face) =>
        load(face).then(
          () => readyFaces.add(face),
          () => console.warn('A chicken face did not load:', face.src),
        ),
      );
  }

  /**
   * Uses up the first face that is ready.
   * @returns {?{src: string}} The face; null shows the drawn angry one instead.
   */
  function take() {
    const face = upcoming.find((candidate) => readyFaces.has(candidate));
    upcoming = upcoming.filter((candidate) => candidate !== face);
    return face ?? null;
  }

  return { prepare, take };
}

const keptPictures = new Map(); // a picture nobody holds may be dropped from memory and drawn late

/**
 * Downloads and decodes a picture, and keeps it.
 * @param {{src: string}} face - The imported image.
 * @returns {Promise<void>} Rejects when it cannot be loaded.
 */
function loadPicture({ src }) {
  const picture = keptPictures.get(src) ?? new Image();
  keptPictures.set(src, picture);
  picture.src = src;
  return picture.decode();
}
