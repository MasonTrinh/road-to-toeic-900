'use client';

// The story picture of the share sheet as a PNG file. It is ready before a button is pressed: Safari only opens the
// phone's share sheet straight from a tap, not after waiting for a picture.
import { useEffect, useState } from 'react';
import { drawStory, STORY_SIZE } from '../rules/storyPicture';

const FILE_NAME = 'toeic-900.png';
const COLOR_NAMES = ['bad', 'set', 'good', 'paper', 'ink', 'muted', 'track', 'shadow', 'pill', 'pillInk'];
const FONT_WEIGHTS = [500, 600, 700];
/** A letter with Vietnamese marks, so the browser loads the font that has them. */
const FONT_SAMPLE = 'Đéo ệ';

/**
 * Draws the picture again whenever the story changes. The last one stays on screen until then, but cannot be sent: it
 * may still show a name or a line that was just switched off.
 * @param {object} story - from storyOf
 * @returns {{file: ?File, address: ?string, hasFailed: boolean}} `file` is null until it matches the story; `address` shows the file in an <img>
 */
export function useStoryPicture(story) {
  const [picture, setPicture] = useState({ storyKey: null, file: null, address: null, hasFailed: false });
  const storyKey = JSON.stringify(story);

  useEffect(() => {
    let isCurrent = true;
    storyFile(story).then(
      (file) => isCurrent && setPicture({ storyKey, file, address: URL.createObjectURL(file), hasFailed: false }),
      () => isCurrent && setPicture({ storyKey, file: null, address: null, hasFailed: true }),
    );
    return () => {
      isCurrent = false;
    };
  }, [storyKey]);

  useEffect(() => () => URL.revokeObjectURL(picture.address), [picture.address]);

  return { ...picture, file: picture.storyKey === storyKey ? picture.file : null };
}

/**
 * Draws a story into a PNG file.
 * @param {object} story - from storyOf
 * @returns {Promise<File>} 1080 x 1920; rejects when the face cannot be loaded or the browser gives no picture
 */
async function storyFile(story) {
  const [chick] = await Promise.all([
    loadPicture(facePath(story.faceName)),
    ...FONT_WEIGHTS.map((weight) => document.fonts.load(`${weight} 40px "Be Vietnam Pro"`, FONT_SAMPLE)),
  ]);
  const canvas = Object.assign(document.createElement('canvas'), STORY_SIZE);
  drawStory(canvas.getContext('2d'), story, { chick, colors: storyColors(), site: window.location.host });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The browser could not make the picture.');
  return new File([blob], FILE_NAME, { type: 'image/png' });
}

/**
 * Where the large copy of a face is.
 * @param {string} faceName - "onFire"
 * @returns {string} "/brand/chick-stories/on-fire.webp"
 */
function facePath(faceName) {
  const fileName = faceName.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
  return `/brand/chick-stories/${fileName}.webp`;
}

/**
 * Loads a picture until it can be drawn.
 * @param {string} source - its address
 * @returns {Promise<HTMLImageElement>} rejects when it cannot be loaded
 */
async function loadPicture(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

/**
 * The colours of the picture, from tokens.css: `--story-pill-ink` as `pillInk`.
 * @returns {object} name → CSS colour
 */
function storyColors() {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    COLOR_NAMES.map((name) => {
      const token = '--story-' + name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
      return [name, style.getPropertyValue(token).trim()];
    }),
  );
}
