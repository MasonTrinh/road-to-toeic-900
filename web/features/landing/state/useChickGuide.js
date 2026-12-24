import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { showChickOncePictureIsReady } from '../rules/chickArrival';
import { flyOn, takeOff } from '../rules/chickFlight';
import { currentPerch, paintWalkedRoad, placeOf } from '../rules/chickPlaces';
import { CHICK_FIRST_LINE } from '../rules/sampleContent';
import { CHICK_EVENT, wantsLessMotion } from './chickEvents';

const LAND_TIMING = { duration: 360, easing: 'ease-out' }; // clean-code-ok: animation timing
const REMARK_MS = 2400; // how long a short remark replaces the guiding line
const REACTION_MS = 900;
const STOPPED_WALKING_MS = 160;
const MEDIA_EVENTS = ['play', 'pause', 'ended'];
const BIT_COLORS = ['var(--warning)', 'var(--danger)', 'var(--success)', 'var(--brand)'];
const BIT_COUNT = 12;
const BIT_TIMING = { duration: 820, easing: 'cubic-bezier(.15,.7,.4,1)' }; // clean-code-ok: animation timing
const BIT_REACH = { near: 60, step: 22, rings: 3, drop: 26 }; // clean-code-ok: px, by eye

/**
 * Moves the chick with the reader: it hops to the perch being read, walks the road beside the stops, says that perch's
 * line, and reacts to tellChick().
 * @returns {{root: object, body: object, state: string, line: string, carriedWord: string}} Refs for the
 *   two moving parts and what to show.
 */
export function useChickGuide() {
  const root = useRef(null);
  const body = useRef(null);
  const [state, setState] = useState('');
  const [line, setLine] = useState(CHICK_FIRST_LINE);
  const [carriedWord, setCarriedWord] = useState('');

  useLayoutEffect(showChickOncePictureIsReady, []);

  useEffect(() => {
    const guide = root.current;
    const page = guide.closest('.lp');
    let place = null;
    let flight = null; // null while the chick stands
    let flightFrame = 0;
    let frame = 0;
    let remark = 0;
    let calm = 0;
    let rest = 0;

    /**
     * Puts the chick at a place without moving through the space between.
     * @param {{x: number, y: number, size: number}} target - The place.
     * @returns {void}
     */
    function put({ x, y, size }) {
      guide.dataset.placed = '';
      guide.style.transform = `translate(${x}px, ${y}px)`;
      guide.style.width = `${size}px`;
    }

    /**
     * Finds the place for the current scroll position and goes there.
     * @returns {void}
     */
    function settle() {
      paintWalkedRoad(page);
      const before = place;
      place = placeOf(currentPerch(page), page);
      page.dataset.mood = place.perch.dataset.mood || '';
      guide.dataset.side = place.side;
      if (!remark) setLine(place.perch.dataset.say);
      const isSamePlace = !before || (before.perch === place.perch && before.side === place.side);
      if (flight) return; // it already flies to `place`, wherever that is now
      if (!isSamePlace && !wantsLessMotion()) fly(before);
      else put(place);
    }

    /**
     * Settles once in the next frame, however many events ask for it.
     * @returns {void}
     */
    function settleSoon() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(settle);
    }

    /**
     * Flies from the last place to the current one, and follows when that changes on the way.
     * @param {object} before - The last place.
     * @returns {void}
     */
    function fly(before) {
      flight = takeOff(before);
      setState('fly');
      let last = performance.now();
      flightFrame = requestAnimationFrame(function nextFrame() {
        const now = performance.now();
        const top = -page.getBoundingClientRect().top;
        flight = flyOn(flight, place, { top, bottom: top + innerHeight }, (now - last) / 1000); // clean-code-ok: ms to s
        last = now;
        if (flight.hasArrived) return land();
        put(flight);
        flightFrame = requestAnimationFrame(nextFrame);
      });
    }

    /**
     * Ends a flight: the chick squashes and the card under it gives way.
     * @returns {void}
     */
    function land() {
      flight = null;
      setState('');
      put(place);
      const squash = [{ transform: 'scale(1.18,.78)' }, { transform: 'scale(.92,1.1)' }, { transform: 'none' }];
      body.current.animate(squash, LAND_TIMING);
      const { perch, side } = place;
      if (side !== 'right')
        perch.animate([{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 0' }], LAND_TIMING);
      if (perch.dataset.perch === 'cards') setCarriedWord('');
    }

    /**
     * Reacts to a demo: cheers or shakes its head, and may say a short remark.
     * @param {CustomEvent} event - From tellChick().
     * @returns {void}
     */
    function react({ detail }) {
      if (detail.word) setCarriedWord(detail.word);
      if (detail.say) {
        clearTimeout(remark);
        setLine(detail.say);
        remark = setTimeout(() => {
          remark = 0;
          settle();
        }, REMARK_MS);
      }
      const isWrong = detail.mood === 'oops';
      setState('');
      requestAnimationFrame(() => setState(isWrong ? 'oops' : 'cheer'));
      if (!isWrong && !wantsLessMotion()) throwConfetti(guide);
      clearTimeout(calm);
      calm = setTimeout(() => setState(''), REACTION_MS);
      settleSoon();
    }

    /**
     * Sways while any recording on the page plays.
     * @param {Event} event - play, pause or ended of an audio element.
     * @returns {void}
     */
    function dance(event) {
      guide.dataset.dance = event.type === 'play' ? 'on' : '';
    }

    /**
     * Walks while the page scrolls beside the road.
     * @returns {void}
     */
    function walk() {
      guide.dataset.walk = place?.side === 'right' ? 'on' : '';
      clearTimeout(rest);
      rest = setTimeout(() => {
        guide.dataset.walk = '';
      }, STOPPED_WALKING_MS);
      settleSoon();
    }

    settle();
    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };
    const resized = new ResizeObserver(settleSoon);
    resized.observe(page);
    // A demo may change what its perch says ("What does "invoice" mean?").
    const said = new MutationObserver(settleSoon);
    said.observe(page, { subtree: true, attributes: true, attributeFilter: ['data-say'] });
    window.addEventListener('scroll', walk, options);
    window.addEventListener(CHICK_EVENT, react, options);
    MEDIA_EVENTS.forEach((type) => document.addEventListener(type, dance, { ...options, capture: true }));
    return () => {
      listening.abort();
      resized.disconnect();
      said.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(flightFrame);
      [remark, calm, rest].forEach(clearTimeout);
    };
  }, []);

  return { root, body, state, line, carriedWord };
}

/**
 * Throws a ring of paper bits around the chick.
 * @param {HTMLElement} guide - The chick.
 * @returns {void}
 */
function throwConfetti(guide) {
  for (let index = 0; index < BIT_COUNT; index += 1) {
    const bit = document.createElement('i');
    bit.className = 'lp-bit';
    bit.style.background = BIT_COLORS[index % BIT_COLORS.length];
    guide.append(bit);
    const angle = (Math.PI * 2 * index) / BIT_COUNT;
    const reach = BIT_REACH.near + (index % BIT_REACH.rings) * BIT_REACH.step;
    const x = Math.cos(angle) * reach; // clean-code-ok: a coordinate
    const y = Math.sin(angle) * reach; // clean-code-ok: a coordinate
    const flight = bit.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) rotate(200deg)`, opacity: 1 },
        { transform: `translate(${x}px,${y + BIT_REACH.drop}px) scale(.3) rotate(320deg)`, opacity: 0 },
      ],
      BIT_TIMING,
    );
    flight.onfinish = () => bit.remove();
  }
}
