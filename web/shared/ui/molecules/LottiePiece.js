'use client';

// One Lottie piece. Knows no festival or placement; the caller handles that with a
// class. Here: load the file, play, stop, clean up.
//
// The library is imported DYNAMICALLY, using `lottie_light` (SVG renderer only, no
// canvas or html), so pages with no piece download no lottie bytes.

import { useCallback, useEffect, useRef } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * @param src    path to the .json file
 * @param still  stay still instead of playing (focus screens, or deliberately static pieces)
 * @param speed  speed factor, 1 = as authored
 * @param rest   frame to hold when stopped, as a 0-1 fraction of the duration
 */
export function LottiePiece({
  src,
  className = '',
  style,
  still = false,
  speed = 1,
  rest = 0.4,
}) {
  const hostRef = useRef(null);
  const animRef = useRef(null);

  // Latest params in a ref: `apply` is also called by the DOMLoaded event, AFTER the
  // effect has run, so it cannot rely on values captured in an old render.
  const wantRef = useRef({ still, speed, rest });
  wantRef.current = { still, speed, rest };

  const apply = useCallback(() => {
    const anim = animRef.current;
    if (!anim) return;
    const want = wantRef.current;
    anim.setSpeed(want.speed);
    if (want.still || prefersReducedMotion()) {
      anim.goToAndStop(Math.round(anim.totalFrames * want.rest), true);
    } else {
      anim.play();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const lottie = (await import('lottie-web/build/player/lottie_light')).default;
        if (cancelled || !hostRef.current) return;

        const anim = lottie.loadAnimation({
          container: hostRef.current,
          renderer: 'svg',
          loop: true,
          // Decide play/stop ourselves; autoplaying then stopping would flicker for
          // people with "reduce motion" on.
          autoplay: false,
          path: src,
          rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
        });
        animRef.current = anim;

        // MUST call from here. `totalFrames` exists only after loading, and when the
        // control effect below first runs the animation does not exist yet (the
        // dynamic import is still pending).
        anim.addEventListener('DOMLoaded', apply);
      } catch {
        // Bad path, broken file, blocked network: ignore silently.
        // Decoration must not break a study screen.
      }
    })();

    return () => {
      cancelled = true;
      animRef.current?.destroy();
      animRef.current = null;
    };
  }, [src, apply]);

  /**
   * Update after loading, e.g. when navigating to a focus screen.
   *
   * CSS cannot reach it: the `prefers-reduced-motion` rule in base.css only stops CSS
   * animations, while Lottie draws each frame with JS and would keep going.
   *
   * Stopping holds a middle frame, not frame 0: the first frame of nearly every Lottie
   * is the state before anything appears, nearly blank. Reducing motion means less
   * movement, not removing content.
   */
  useEffect(() => {
    if (animRef.current?.isLoaded) apply();
  }, [still, speed, rest, apply]);

  return <div className={className} style={style} ref={hostRef} />;
}
