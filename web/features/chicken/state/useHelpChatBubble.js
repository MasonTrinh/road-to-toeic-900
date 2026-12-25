'use client';

// Decides on the live page when the chicken's button speaks (rules/helpChatBubble) and takes the words away again.
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { loadJson, saveJson } from '@/shared/lib/storage/browserStorage';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';
import { bubbleText, dueBubble, recordAfterBubble, recordOfToday } from '../rules/helpChatBubble';
import { overlapsAny } from '../rules/overlap';
import { forgetWrongStreak, isLearnerStuck } from './wrongStreak';

const SETTLE_MS = 2000; // PROVISIONAL: a page is left alone this long before the chicken speaks, then asked again
const WATCH_MS = 250; // how soon the bubble makes way for audio, typing or a reaction
const EDGE_PX = 8; // inside the round face, also when only its edge shows
const GAME = '.app-shell .arcade:not(.arcade-home)'; // a word game may run on a page that is no work screen
const REACTION = '.app-shell .chick-says';
const TYPING = 'input, textarea, select, [contenteditable="true"]';
// What the bubble may never lie on while the learner is answering or reading. On a list it may cover a card for a moment.
const KEEP_CLEAR = [
  '.app-shell :is(.card, button, a[href], input, textarea, select, label)',
  '.app-shell .screen-layout > :not(.screen-body)',
].join();

/**
 * What the button says now.
 * @param {{face: {current: ?HTMLElement}, heat: number, account: object, isWorkScreen: boolean, isAllowed: boolean}} chicken -
 *   `account` is useAuth(); `isAllowed` false while the chat is open or the chicken is hidden, silenced or gentle
 * @returns {{text: string, box: {current: ?HTMLElement}, leave: () => void, close: () => void}} `text` is '' when it is
 *   quiet; `box` goes on the bubble; `leave` takes it away, `close` also keeps it away for the day.
 */
export function useHelpChatBubble({ face, heat, account, isWorkScreen, isAllowed }) {
  const pathname = usePathname();
  const [said, setSaid] = useState(null); // { kind, text }
  const box = useRef(null);
  const leave = useCallback(() => setSaid(null), []);
  const { anonymous: isGuest, cloud: canChat } = account;

  // Asks again and again: what makes the page busy (audio, a reaction, a field) starts and ends without a render here.
  useEffect(() => {
    if (!isAllowed || said) return undefined;
    const timer = setInterval(() => {
      const now = new Date();
      const isAnswering = isAnsweringOn(isWorkScreen);
      const moment = { now, record: readRecord(now), isStuck: isLearnerStuck(), isWorkScreen: isAnswering, canChat };
      const kind = dueBubble(moment);
      if (kind && !isPageBusy() && !isCovered(face.current)) {
        setSaid({ kind, text: bubbleText({ kind, heat, isGuest, now }) });
      }
    }, SETTLE_MS);
    return () => clearInterval(timer);
  }, [isAllowed, said, pathname, isWorkScreen, heat, isGuest, canChat, face]);

  // Before it is painted: no room, no bubble, and it does not count as said.
  useLayoutEffect(() => {
    if (!said) return;
    if (isAnsweringOn(isWorkScreen) && !hasRoom(box.current)) {
      setSaid(null);
      return;
    }
    const now = new Date();
    saveJson(STORAGE_KEYS.chickenBubble, recordAfterBubble(readRecord(now), said.kind, now));
    if (said.kind === 'help') forgetWrongStreak();
  }, [said, isWorkScreen]);

  useEffect(() => {
    if (!said) return undefined;
    const timer = setInterval(() => {
      if (isPageBusy() || isCovered(face.current) || (isAnsweringOn(isWorkScreen) && !hasRoom(box.current))) leave();
    }, WATCH_MS);
    return () => clearInterval(timer);
  }, [said, isWorkScreen, leave, face]);

  // Another screen, another heat or an opened chat: the words no longer fit.
  useEffect(() => leave, [pathname, heat, isAllowed, leave]);

  /**
   * The learner sent it away: quiet until the next day of the chicken.
   * @returns {void}
   */
  function close() {
    saveJson(STORAGE_KEYS.chickenBubble, { ...readRecord(new Date()), isClosed: true });
    leave();
  }

  return { text: isAllowed && said ? said.text : '', box, leave, close };
}

/**
 * What the button said today on this device. Read each time: another tab may have spoken.
 * @param {Date} now - the device's time
 * @returns {object} a BubbleRecord
 */
function readRecord(now) {
  return recordOfToday(loadJson(STORAGE_KEYS.chickenBubble), now);
}

/**
 * Whether questions, a lesson or a game are on screen.
 * @param {boolean} isWorkScreen - what the address says
 * @returns {boolean} true also for a game on the vocabulary page
 */
function isAnsweringOn(isWorkScreen) {
  return isWorkScreen || Boolean(document.querySelector(GAME));
}

/**
 * Whether this is a bad moment: the tab is hidden, audio plays, something is being typed or the chicken already reacts.
 * @returns {boolean} true to stay quiet
 */
function isPageBusy() {
  return (
    document.hidden ||
    Boolean(document.activeElement?.matches(TYPING)) ||
    Boolean(document.querySelector(REACTION)) ||
    [...document.querySelectorAll('audio')].some((audio) => !audio.paused && !audio.ended)
  );
}

/**
 * Whether a dialog, the drawer or a cover lies over the face.
 * @param {?HTMLElement} face - the round button
 * @returns {boolean} true also when there is no face
 */
function isCovered(face) {
  if (!face) return true;
  const { left, top, height } = face.getBoundingClientRect();
  return !face.contains(document.elementFromPoint(left + EDGE_PX, top + height / 2));
}

/**
 * Whether the bubble keeps clear of questions, answers and bars.
 * @param {?HTMLElement} bubble - measured where it stands; offset* leaves its entrance motion out
 * @returns {boolean} false when it would cover one
 */
function hasRoom(bubble) {
  if (!bubble) return false;
  const { offsetLeft: left, offsetTop: top, offsetWidth, offsetHeight } = bubble;
  const area = { left, top, right: left + offsetWidth, bottom: top + offsetHeight };
  return !overlapsAny(
    area,
    [...document.querySelectorAll(KEEP_CLEAR)].map((item) => item.getBoundingClientRect()),
  );
}
