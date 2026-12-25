// Every chicken picture with its marker sketch (scripts/draw-sketch-pictures.mjs draws them, in the same size).
// `new URL` gives the address alone: an import would bring a blurred preview too, and the picture's own serves both.
import facesAsleep from '@/public/brand/chick-faces/asleep.webp';
import facesCrying from '@/public/brand/chick-faces/crying.webp';
import facesDeadpan from '@/public/brand/chick-faces/deadpan.webp';
import facesDisgusted from '@/public/brand/chick-faces/disgusted.webp';
import facesDizzy from '@/public/brand/chick-faces/dizzy.webp';
import facesExhausted from '@/public/brand/chick-faces/exhausted.webp';
import facesExploding from '@/public/brand/chick-faces/exploding.webp';
import facesEyeroll from '@/public/brand/chick-faces/eyeroll.webp';
import facesFacepalm from '@/public/brand/chick-faces/facepalm.webp';
import facesFurious from '@/public/brand/chick-faces/furious.webp';
import facesInspecting from '@/public/brand/chick-faces/inspecting.webp';
import facesMocking from '@/public/brand/chick-faces/mocking.webp';
import facesOnFire from '@/public/brand/chick-faces/on-fire.webp';
import facesRollingLaugh from '@/public/brand/chick-faces/rolling-laugh.webp';
import facesScolding from '@/public/brand/chick-faces/scolding.webp';
import facesShocked from '@/public/brand/chick-faces/shocked.webp';
import facesSideEye from '@/public/brand/chick-faces/side-eye.webp';
import facesSlowClap from '@/public/brand/chick-faces/slow-clap.webp';
import facesSmirk from '@/public/brand/chick-faces/smirk.webp';
import facesSoulLeaving from '@/public/brand/chick-faces/soul-leaving.webp';
import facesStomping from '@/public/brand/chick-faces/stomping.webp';
import facesTongueOut from '@/public/brand/chick-faces/tongue-out.webp';
import facesTurnedAway from '@/public/brand/chick-faces/turned-away.webp';
import facesWandSmack from '@/public/brand/chick-faces/wand-smack.webp';
import scenesCards from '@/public/brand/chick-scenes/cards.webp';
import scenesClimb from '@/public/brand/chick-scenes/climb.webp';
import scenesEmpty from '@/public/brand/chick-scenes/empty.webp';
import scenesExam from '@/public/brand/chick-scenes/exam.webp';
import scenesGameBlast from '@/public/brand/chick-scenes/game-blast.webp';
import scenesGameBlocks from '@/public/brand/chick-scenes/game-blocks.webp';
import scenesGameMatch from '@/public/brand/chick-scenes/game-match.webp';
import scenesGameMeaning from '@/public/brand/chick-scenes/game-meaning.webp';
import scenesGameSpell from '@/public/brand/chick-scenes/game-spell.webp';
import scenesGameSprint from '@/public/brand/chick-scenes/game-sprint.webp';
import scenesGame from '@/public/brand/chick-scenes/game.webp';
import scenesLetter from '@/public/brand/chick-scenes/letter.webp';
import scenesListening from '@/public/brand/chick-scenes/listening.webp';
import scenesLookup from '@/public/brand/chick-scenes/lookup.webp';
import scenesLost from '@/public/brand/chick-scenes/lost.webp';
import scenesPainterPaint from '@/public/brand/chick-scenes/painter-paint.webp';
import scenesPainter from '@/public/brand/chick-scenes/painter.webp';
import scenesPhoto from '@/public/brand/chick-scenes/photo.webp';
import scenesPush from '@/public/brand/chick-scenes/push.webp';
import scenesQuiz from '@/public/brand/chick-scenes/quiz.webp';
import scenesTheory from '@/public/brand/chick-scenes/theory.webp';
import scenesTrophy from '@/public/brand/chick-scenes/trophy.webp';
import scenesUnplugged from '@/public/brand/chick-scenes/unplugged.webp';
import scenesWrite from '@/public/brand/chick-scenes/write.webp';
import bigFurious from '@/public/brand/chick-big/furious.webp';
import bigShocked from '@/public/brand/chick-big/shocked.webp';
import bigSideEye from '@/public/brand/chick-big/side-eye.webp';
import bigSlowClap from '@/public/brand/chick-big/slow-clap.webp';
import bigSmirk from '@/public/brand/chick-big/smirk.webp';
import chickHello from '@/public/brand/chick-hello.webp';

const SKETCHES = new Map([
  [facesAsleep.src, new URL('../../public/brand/sketch/chick-faces/asleep.webp', import.meta.url).pathname],
  [facesCrying.src, new URL('../../public/brand/sketch/chick-faces/crying.webp', import.meta.url).pathname],
  [facesDeadpan.src, new URL('../../public/brand/sketch/chick-faces/deadpan.webp', import.meta.url).pathname],
  [facesDisgusted.src, new URL('../../public/brand/sketch/chick-faces/disgusted.webp', import.meta.url).pathname],
  [facesDizzy.src, new URL('../../public/brand/sketch/chick-faces/dizzy.webp', import.meta.url).pathname],
  [facesExhausted.src, new URL('../../public/brand/sketch/chick-faces/exhausted.webp', import.meta.url).pathname],
  [facesExploding.src, new URL('../../public/brand/sketch/chick-faces/exploding.webp', import.meta.url).pathname],
  [facesEyeroll.src, new URL('../../public/brand/sketch/chick-faces/eyeroll.webp', import.meta.url).pathname],
  [facesFacepalm.src, new URL('../../public/brand/sketch/chick-faces/facepalm.webp', import.meta.url).pathname],
  [facesFurious.src, new URL('../../public/brand/sketch/chick-faces/furious.webp', import.meta.url).pathname],
  [facesInspecting.src, new URL('../../public/brand/sketch/chick-faces/inspecting.webp', import.meta.url).pathname],
  [facesMocking.src, new URL('../../public/brand/sketch/chick-faces/mocking.webp', import.meta.url).pathname],
  [facesOnFire.src, new URL('../../public/brand/sketch/chick-faces/on-fire.webp', import.meta.url).pathname],
  [
    facesRollingLaugh.src,
    new URL('../../public/brand/sketch/chick-faces/rolling-laugh.webp', import.meta.url).pathname,
  ],
  [facesScolding.src, new URL('../../public/brand/sketch/chick-faces/scolding.webp', import.meta.url).pathname],
  [facesShocked.src, new URL('../../public/brand/sketch/chick-faces/shocked.webp', import.meta.url).pathname],
  [facesSideEye.src, new URL('../../public/brand/sketch/chick-faces/side-eye.webp', import.meta.url).pathname],
  [facesSlowClap.src, new URL('../../public/brand/sketch/chick-faces/slow-clap.webp', import.meta.url).pathname],
  [facesSmirk.src, new URL('../../public/brand/sketch/chick-faces/smirk.webp', import.meta.url).pathname],
  [facesSoulLeaving.src, new URL('../../public/brand/sketch/chick-faces/soul-leaving.webp', import.meta.url).pathname],
  [facesStomping.src, new URL('../../public/brand/sketch/chick-faces/stomping.webp', import.meta.url).pathname],
  [facesTongueOut.src, new URL('../../public/brand/sketch/chick-faces/tongue-out.webp', import.meta.url).pathname],
  [facesTurnedAway.src, new URL('../../public/brand/sketch/chick-faces/turned-away.webp', import.meta.url).pathname],
  [facesWandSmack.src, new URL('../../public/brand/sketch/chick-faces/wand-smack.webp', import.meta.url).pathname],
  [scenesCards.src, new URL('../../public/brand/sketch/chick-scenes/cards.webp', import.meta.url).pathname],
  [scenesClimb.src, new URL('../../public/brand/sketch/chick-scenes/climb.webp', import.meta.url).pathname],
  [scenesEmpty.src, new URL('../../public/brand/sketch/chick-scenes/empty.webp', import.meta.url).pathname],
  [scenesExam.src, new URL('../../public/brand/sketch/chick-scenes/exam.webp', import.meta.url).pathname],
  [scenesGameBlast.src, new URL('../../public/brand/sketch/chick-scenes/game-blast.webp', import.meta.url).pathname],
  [scenesGameBlocks.src, new URL('../../public/brand/sketch/chick-scenes/game-blocks.webp', import.meta.url).pathname],
  [scenesGameMatch.src, new URL('../../public/brand/sketch/chick-scenes/game-match.webp', import.meta.url).pathname],
  [
    scenesGameMeaning.src,
    new URL('../../public/brand/sketch/chick-scenes/game-meaning.webp', import.meta.url).pathname,
  ],
  [scenesGameSpell.src, new URL('../../public/brand/sketch/chick-scenes/game-spell.webp', import.meta.url).pathname],
  [scenesGameSprint.src, new URL('../../public/brand/sketch/chick-scenes/game-sprint.webp', import.meta.url).pathname],
  [scenesGame.src, new URL('../../public/brand/sketch/chick-scenes/game.webp', import.meta.url).pathname],
  [scenesLetter.src, new URL('../../public/brand/sketch/chick-scenes/letter.webp', import.meta.url).pathname],
  [scenesListening.src, new URL('../../public/brand/sketch/chick-scenes/listening.webp', import.meta.url).pathname],
  [scenesLookup.src, new URL('../../public/brand/sketch/chick-scenes/lookup.webp', import.meta.url).pathname],
  [scenesLost.src, new URL('../../public/brand/sketch/chick-scenes/lost.webp', import.meta.url).pathname],
  [
    scenesPainterPaint.src,
    new URL('../../public/brand/sketch/chick-scenes/painter-paint.webp', import.meta.url).pathname,
  ],
  [scenesPainter.src, new URL('../../public/brand/sketch/chick-scenes/painter.webp', import.meta.url).pathname],
  [scenesPhoto.src, new URL('../../public/brand/sketch/chick-scenes/photo.webp', import.meta.url).pathname],
  [scenesPush.src, new URL('../../public/brand/sketch/chick-scenes/push.webp', import.meta.url).pathname],
  [scenesQuiz.src, new URL('../../public/brand/sketch/chick-scenes/quiz.webp', import.meta.url).pathname],
  [scenesTheory.src, new URL('../../public/brand/sketch/chick-scenes/theory.webp', import.meta.url).pathname],
  [scenesTrophy.src, new URL('../../public/brand/sketch/chick-scenes/trophy.webp', import.meta.url).pathname],
  [scenesUnplugged.src, new URL('../../public/brand/sketch/chick-scenes/unplugged.webp', import.meta.url).pathname],
  [scenesWrite.src, new URL('../../public/brand/sketch/chick-scenes/write.webp', import.meta.url).pathname],
  [bigFurious.src, new URL('../../public/brand/sketch/chick-big/furious.webp', import.meta.url).pathname],
  [bigShocked.src, new URL('../../public/brand/sketch/chick-big/shocked.webp', import.meta.url).pathname],
  [bigSideEye.src, new URL('../../public/brand/sketch/chick-big/side-eye.webp', import.meta.url).pathname],
  [bigSlowClap.src, new URL('../../public/brand/sketch/chick-big/slow-clap.webp', import.meta.url).pathname],
  [bigSmirk.src, new URL('../../public/brand/sketch/chick-big/smirk.webp', import.meta.url).pathname],
  [chickHello.src, new URL('../../public/brand/sketch/chick-hello.webp', import.meta.url).pathname],
]);

/**
 * The marker sketch of a picture.
 * @param {{src: string}} picture - An imported picture.
 * @returns {{src: string, width: number, height: number, blurDataURL?: string}} The sketch; the picture itself when it has
 *   none, e.g. the marks of the events.
 */
export function sketchOf(picture) {
  const src = SKETCHES.get(picture.src);
  return src ? { ...picture, src } : picture;
}

/**
 * The picture this page shows, for code outside a component.
 * @param {{src: string}} picture - An imported picture.
 * @returns {{src: string}} The sketch in the Whiteboard design, otherwise the picture.
 */
export function pictureOnPage(picture) {
  return document.documentElement.dataset.design === 'whiteboard' ? sketchOf(picture) : picture;
}
