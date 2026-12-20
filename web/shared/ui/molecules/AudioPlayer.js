'use client';

import { Button } from '@/shared/ui/atoms/Button';
import { Select } from '@/shared/ui/atoms/Select';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useCallback, useEffect, useRef, useState } from 'react';

// 0.75× is very useful for TOEIC listening, and for a stubborn sentence 0.5× or 0.25×
// separates the sounds. Above 1× is for replaying material already learned.
const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

// Arrow keys jump 2 seconds, PageUp/PageDown 10, Home/End to the ends. 2 seconds is
// about one phrase: enough to re-hear a missed spot without leaving the sentence.
const BUOC = 2;
const BUOC_LON = 10;
const REWIND_SECONDS = 5;

const phut = (s) => {
  if (!Number.isFinite(s)) return '–:––';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

/**
 * Compact player: play/pause, DRAG to seek, time display, speed choice.
 * Knows nothing about lessons.
 *
 * Draggable, not just clickable: dictation is mostly replaying one stretch over and
 * over. Clicking means aiming again each time; dragging lets you scrub.
 *
 * And it shows time, because without it "that bit earlier" is vague: the learner
 * cannot tell themselves where to go back to.
 *
 * `children` sit at the end of the same row (e.g. a Transcript button).
 * @param {{src?: string, onEnded?: Function, shortcuts?: boolean, autoPlay?: boolean, loop?: boolean, onPlayingChange?: Function, children?: any}} props
 * @returns {JSX.Element} The player.
 */
export function AudioPlayer({ src, onEnded, shortcuts, autoPlay, loop, onPlayingChange, children }) {
  const t = useTranslation();
  const ref = useRef(null);
  const seekRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(NaN);
  const [keo, setKeo] = useState(false);

  // New track: reset playing state and position. Keep the chosen speed: someone
  // studying slowly wants the next sentence slow too.
  useEffect(() => {
    setPlaying(false);
    setCur(0);
    setDur(NaN);
    // The browser may block autoplay; the ▶ button still works.
    if (autoPlay) ref.current?.play().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only play on track change
  }, [src]);

  useEffect(() => {
    onPlayingChange?.(playing);
  }, [playing, onPlayingChange]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      el.playbackRate = rate;
      el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const changeRate = (value) => {
    setRate(value);
    if (ref.current) ref.current.playbackRate = value;
  };

  /** Jump to a time, clamped to [0, dur]. */
  const toi = useCallback((giay) => {
    const audio = ref.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const t = Math.max(0, Math.min(giay, audio.duration));
    audio.currentTime = t;
    setCur(t);
  }, []);

  /**
   * Turn a pointer x position into a time.
   *
   * Measured on the RAIL, not the whole hit area: the rail is inset by the thumb
   * radius so the thumb does not overflow, so the hit area is wider. Measuring the
   * outer box would skew dragging near the ends.
   */
  const tuToaDo = useCallback((clientX) => {
    const el = ref.current;
    const box = seekRef.current?.getBoundingClientRect();
    if (!el || !box || !box.width || !Number.isFinite(el.duration)) return null;
    const tiLe = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    return tiLe * el.duration;
  }, []);

  // Pointer Events, not mouse events: one path for mouse and touch.
  // setPointerCapture keeps the drag alive outside the bar.
  const onPointerDown = (e) => {
    const t = tuToaDo(e.clientX);
    if (t === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setKeo(true);
    toi(t);
  };

  const onPointerMove = (e) => {
    if (!keo) return;
    const t = tuToaDo(e.clientX);
    if (t !== null) toi(t);
  };

  const ketThucKeo = (e) => {
    if (!keo) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setKeo(false);
  };

  const onKeyDown = (e) => {
    const el = ref.current;
    if (!el || !Number.isFinite(el.duration)) return;
    const map = {
      ArrowLeft: -BUOC,
      ArrowRight: BUOC,
      ArrowDown: -BUOC,
      ArrowUp: BUOC,
      PageDown: -BUOC_LON,
      PageUp: BUOC_LON,
    };
    if (e.key in map) {
      e.preventDefault();
      toi(el.currentTime + map[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      toi(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      toi(el.duration);
    }
  };

  const pct = Number.isFinite(dur) && dur > 0 ? (cur / dur) * 100 : 0;

  return (
    <div className="track">
      <button className="play" onClick={toggle} type="button" aria-label={playing ? t('Pause') : t('Play')}>
        {playing ? '❚❚' : '▶'}
      </button>

      {shortcuts && (
        <Button
          size="sm"
          variant="ghost"
          className="rewind"
          onClick={() => toi(ref.current.currentTime - REWIND_SECONDS)}
        >
          ↶ 5s
        </Button>
      )}
      <div className="track-main">
        {/* role="slider" + tabIndex: a plain clickable <span> is unreachable by
            keyboard and meaningless to screen readers. */}
        <div
          className={`seek ${keo ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label={t('Playback position')}
          aria-valuemin={0}
          aria-valuemax={Number.isFinite(dur) ? Math.round(dur) : 0}
          aria-valuenow={Math.round(cur)}
          aria-valuetext={t('{0} of {1}', [phut(cur), phut(dur)])}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={ketThucKeo}
          onPointerCancel={ketThucKeo}
          onKeyDown={onKeyDown}
        >
          {/* The rail is inset by the thumb radius so the thumb stays inside the bar
              at both ends. With a negative margin instead, half the thumb stuck out
              at 0:00 into the play button. */}
          <span className="seek-rail" ref={seekRef}>
            <i className="seek-fill" style={{ width: `${pct}%` }} />
            <i className="seek-thumb" style={{ left: `${pct}%` }} />
          </span>
        </div>

        <div className="track-time">
          <span className="track-now">{phut(cur)}</span>
          <span>{phut(dur)}</span>
        </div>
      </div>

      <Select
        className="rate-select"
        size="sm"
        value={rate}
        onChange={(e) => changeRate(Number(e.target.value))}
        aria-label={t('Playback speed')}
        title={t('Playback speed')}
      >
        {RATES.map((r) => (
          <option key={r} value={r}>
            {r}×
          </option>
        ))}
      </Select>
      {children}

      {/* preload="metadata", not "none": the length is needed to show time and to
          allow dragging BEFORE play. Only the start of the file is fetched. */}
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        loop={loop}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onDurationChange={(e) => setDur(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          // Ignore while dragging, or the thumb jumps back to the playing position.
          if (!keo) setCur(e.currentTarget.currentTime);
        }}
        onPlay={(e) => {
          // Changing src resets the speed to 1×, so reapply the chosen one.
          e.currentTarget.playbackRate = rate;
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          onEnded?.();
        }}
      />
    </div>
  );
}
